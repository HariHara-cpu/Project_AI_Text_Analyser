const OCRService = require('./ocrService');
const AIService = require('./aiService');
const DocumentModel = require('../models/documentModel');
const ClassificationModel = require('../models/classificationModel');
const EntityModel = require('../models/entityModel');
const ProcessingLogModel = require('../models/processingLogModel');

class ProcessingPipeline {
  /**
   * Process a document through the full AI pipeline
   * @param {string} documentId - Database document ID
   * @param {string} filePath - Path to the uploaded file
   * @param {string} mimeType - File MIME type
   */
  static async process(documentId, filePath, mimeType) {
    const startTime = Date.now();

    try {
      // Update status to processing
      await DocumentModel.updateStatus(documentId, 'processing');

      // ===== STEP 1: OCR / Text Extraction =====
      console.log(`📄 [${documentId}] Step 1: Text extraction...`);
      const ocrStart = Date.now();
      await ProcessingLogModel.create({
        documentId,
        stepName: 'ocr',
        status: 'started',
      });

      const { text, pageCount } = await OCRService.extractText(filePath, mimeType);
      const ocrDuration = Date.now() - ocrStart;

      await ProcessingLogModel.create({
        documentId,
        stepName: 'ocr',
        status: 'completed',
        durationMs: ocrDuration,
        details: { charCount: text.length, pageCount },
      });

      // Save raw text
      await DocumentModel.updateStatus(documentId, 'processing', text);
      console.log(`✅ [${documentId}] OCR done: ${text.length} chars, ${pageCount} pages (${ocrDuration}ms)`);

      if (!text || text.length < 10) {
        throw new Error('Insufficient text extracted from document');
      }

      // ===== STEP 2: Document Classification =====
      console.log(`🏷️  [${documentId}] Step 2: Classification...`);
      const classStart = Date.now();
      await ProcessingLogModel.create({
        documentId,
        stepName: 'classification',
        status: 'started',
      });

      const classification = await AIService.classifyDocument(text);
      const classDuration = Date.now() - classStart;

      await ClassificationModel.create({
        documentId,
        docType: classification.docType,
        confidence: classification.confidence,
        modelUsed: classification.modelUsed,
      });

      await ProcessingLogModel.create({
        documentId,
        stepName: 'classification',
        status: 'completed',
        durationMs: classDuration,
        details: classification,
      });

      console.log(`✅ [${documentId}] Classified as: ${classification.docType} (${(classification.confidence * 100).toFixed(1)}%)`);

      // ===== STEP 3: Entity Extraction =====
      console.log(`🔍 [${documentId}] Step 3: Entity extraction...`);
      const nerStart = Date.now();
      await ProcessingLogModel.create({
        documentId,
        stepName: 'entity_extraction',
        status: 'started',
      });

      const entities = await AIService.extractEntities(text);
      const nerDuration = Date.now() - nerStart;

      if (entities.length > 0) {
        await EntityModel.createMany(documentId, entities);
      }

      await ProcessingLogModel.create({
        documentId,
        stepName: 'entity_extraction',
        status: 'completed',
        durationMs: nerDuration,
        details: { entityCount: entities.length },
      });

      console.log(`✅ [${documentId}] Extracted ${entities.length} entities (${nerDuration}ms)`);

      // ===== DONE =====
      const totalDuration = Date.now() - startTime;
      await DocumentModel.updateStatus(documentId, 'completed', null, totalDuration);

      console.log(`🎉 [${documentId}] Processing complete! Total: ${totalDuration}ms`);

      return {
        success: true,
        documentId,
        classification,
        entityCount: entities.length,
        processingTime: totalDuration,
      };
    } catch (error) {
      const totalDuration = Date.now() - startTime;
      console.error(`❌ [${documentId}] Processing failed:`, error.message);

      await DocumentModel.updateStatus(documentId, 'failed', null, totalDuration, error.message);
      await ProcessingLogModel.create({
        documentId,
        stepName: 'pipeline',
        status: 'failed',
        durationMs: totalDuration,
        details: { error: error.message },
      });

      return {
        success: false,
        documentId,
        error: error.message,
        processingTime: totalDuration,
      };
    }
  }
}

module.exports = ProcessingPipeline;

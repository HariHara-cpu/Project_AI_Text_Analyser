const path = require('path');
const fs = require('fs');
const DocumentModel = require('../models/documentModel');
const ProcessingPipeline = require('../services/processingPipeline');

class DocumentController {
  /**
   * POST /api/documents/upload
   * Upload and process a document
   */
  static async upload(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const { originalname, filename, mimetype, size } = req.file;
      const filePath = path.join(__dirname, '..', 'uploads', filename);

      // Create document record
      const document = await DocumentModel.create({
        originalFilename: originalname,
        storedFilename: filename,
        fileType: mimetype,
        fileSize: size,
      });

      console.log(`📥 Document uploaded: ${originalname} -> ${document.id}`);

      // Process asynchronously (don't wait for response)
      ProcessingPipeline.process(document.id, filePath, mimetype)
        .then((result) => {
          console.log(`✅ Pipeline complete for ${document.id}:`, result.success ? 'SUCCESS' : 'FAILED');
        })
        .catch((err) => {
          console.error(`❌ Pipeline error for ${document.id}:`, err.message);
        });

      res.status(201).json({
        message: 'Document uploaded successfully. Processing started.',
        document: {
          id: document.id,
          filename: originalname,
          fileType: mimetype,
          fileSize: size,
          status: 'pending',
        },
      });
    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ error: 'Failed to upload document', details: error.message });
    }
  }

  /**
   * GET /api/documents
   * Get all documents with pagination
   */
  static async getAll(req, res) {
    try {
      const limit = parseInt(req.query.limit) || 50;
      const offset = parseInt(req.query.offset) || 0;

      const documents = await DocumentModel.getAll(limit, offset);
      const totalCount = await DocumentModel.getTotalCount();

      res.json({
        documents,
        pagination: {
          total: totalCount,
          limit,
          offset,
          hasMore: offset + limit < totalCount,
        },
      });
    } catch (error) {
      console.error('Get documents error:', error);
      res.status(500).json({ error: 'Failed to fetch documents' });
    }
  }

  /**
   * GET /api/documents/:id
   * Get a single document with all details
   */
  static async getById(req, res) {
    try {
      const document = await DocumentModel.getById(req.params.id);
      if (!document) {
        return res.status(404).json({ error: 'Document not found' });
      }
      res.json(document);
    } catch (error) {
      console.error('Get document error:', error);
      res.status(500).json({ error: 'Failed to fetch document' });
    }
  }

  /**
   * DELETE /api/documents/:id
   * Delete a document and its file
   */
  static async delete(req, res) {
    try {
      const document = await DocumentModel.getById(req.params.id);
      if (!document) {
        return res.status(404).json({ error: 'Document not found' });
      }

      // Delete the file
      const filePath = path.join(__dirname, '..', 'uploads', document.stored_filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      await DocumentModel.delete(req.params.id);
      res.json({ message: 'Document deleted successfully' });
    } catch (error) {
      console.error('Delete document error:', error);
      res.status(500).json({ error: 'Failed to delete document' });
    }
  }

  /**
   * POST /api/documents/:id/reprocess
   * Reprocess a document through the AI pipeline
   */
  static async reprocess(req, res) {
    try {
      const document = await DocumentModel.getById(req.params.id);
      if (!document) {
        return res.status(404).json({ error: 'Document not found' });
      }

      const filePath = path.join(__dirname, '..', 'uploads', document.stored_filename);
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'Original file not found' });
      }

      // Reprocess
      ProcessingPipeline.process(document.id, filePath, document.file_type);

      res.json({ message: 'Reprocessing started', documentId: document.id });
    } catch (error) {
      console.error('Reprocess error:', error);
      res.status(500).json({ error: 'Failed to reprocess document' });
    }
  }
}

module.exports = DocumentController;

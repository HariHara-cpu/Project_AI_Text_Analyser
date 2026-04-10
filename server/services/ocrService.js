const Tesseract = require('tesseract.js');
const pdfParse = require('pdf-parse');
const fs = require('fs');
const path = require('path');

class OCRService {
  /**
   * Extract text from a file (PDF or image)
   * @param {string} filePath - Path to the file
   * @param {string} mimeType - MIME type of the file
   * @returns {Promise<{text: string, pageCount: number}>}
   */
  static async extractText(filePath, mimeType) {
    if (mimeType === 'application/pdf') {
      return await this.extractFromPDF(filePath);
    } else {
      return await this.extractFromImage(filePath);
    }
  }

  /**
   * Extract text from a PDF using pdf-parse
   */
  static async extractFromPDF(filePath) {
    try {
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdfParse(dataBuffer);
      return {
        text: data.text.trim(),
        pageCount: data.numpages || 1,
      };
    } catch (error) {
      console.error('PDF parsing error:', error.message);
      // Fallback: try OCR on the first page
      return {
        text: `[PDF parsing failed: ${error.message}]`,
        pageCount: 1,
      };
    }
  }

  /**
   * Extract text from an image using Tesseract.js OCR
   */
  static async extractFromImage(filePath) {
    try {
      const worker = await Tesseract.createWorker('eng');
      const { data } = await worker.recognize(filePath);
      await worker.terminate();

      return {
        text: data.text.trim(),
        pageCount: 1,
      };
    } catch (error) {
      console.error('OCR error:', error.message);
      return {
        text: `[OCR failed: ${error.message}]`,
        pageCount: 1,
      };
    }
  }
}

module.exports = OCRService;

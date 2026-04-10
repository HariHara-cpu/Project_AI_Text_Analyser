const { pool } = require('../config/database');

class DocumentModel {
  // Create a new document record
  static async create({ originalFilename, storedFilename, fileType, fileSize }) {
    const query = `
      INSERT INTO documents (original_filename, stored_filename, file_type, file_size, status)
      VALUES ($1, $2, $3, $4, 'pending')
      RETURNING *;
    `;
    const values = [originalFilename, storedFilename, fileType, fileSize];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Update document status
  static async updateStatus(id, status, rawText = null, processingTimeMs = null, errorMessage = null) {
    const query = `
      UPDATE documents
      SET status = $2,
          raw_text = COALESCE($3, raw_text),
          processing_time_ms = COALESCE($4, processing_time_ms),
          error_message = COALESCE($5, error_message),
          updated_at = NOW()
      WHERE id = $1
      RETURNING *;
    `;
    const values = [id, status, rawText, processingTimeMs, errorMessage];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Get all documents with classifications
  static async getAll(limit = 50, offset = 0) {
    const query = `
      SELECT d.*, c.doc_type AS classification, c.confidence AS classification_confidence,
             (SELECT COUNT(*) FROM extracted_entities WHERE document_id = d.id) AS entity_count
      FROM documents d
      LEFT JOIN classifications c ON d.id = c.document_id
      ORDER BY d.upload_date DESC
      LIMIT $1 OFFSET $2;
    `;
    const result = await pool.query(query, [limit, offset]);
    return result.rows;
  }

  // Get single document with all details
  static async getById(id) {
    const docQuery = `SELECT * FROM documents WHERE id = $1;`;
    const classQuery = `SELECT * FROM classifications WHERE document_id = $1;`;
    const entityQuery = `SELECT * FROM extracted_entities WHERE document_id = $1 ORDER BY entity_type;`;
    const logQuery = `SELECT * FROM processing_logs WHERE document_id = $1 ORDER BY created_at;`;

    const [docResult, classResult, entityResult, logResult] = await Promise.all([
      pool.query(docQuery, [id]),
      pool.query(classQuery, [id]),
      pool.query(entityQuery, [id]),
      pool.query(logQuery, [id]),
    ]);

    if (docResult.rows.length === 0) return null;

    return {
      ...docResult.rows[0],
      classification: classResult.rows[0] || null,
      entities: entityResult.rows,
      processingLogs: logResult.rows,
    };
  }

  // Delete a document
  static async delete(id) {
    const query = `DELETE FROM documents WHERE id = $1 RETURNING *;`;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  // Get document count by status
  static async getCountByStatus() {
    const query = `
      SELECT status, COUNT(*) as count
      FROM documents
      GROUP BY status;
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  // Get total document count
  static async getTotalCount() {
    const query = `SELECT COUNT(*) as count FROM documents;`;
    const result = await pool.query(query);
    return parseInt(result.rows[0].count);
  }
}

module.exports = DocumentModel;

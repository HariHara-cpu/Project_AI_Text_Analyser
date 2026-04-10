const { pool } = require('../config/database');

class ProcessingLogModel {
  static async create({ documentId, stepName, status, durationMs = null, details = null }) {
    const query = `
      INSERT INTO processing_logs (document_id, step_name, status, duration_ms, details)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;
    const values = [documentId, stepName, status, durationMs, details ? JSON.stringify(details) : null];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async getByDocumentId(documentId) {
    const query = `
      SELECT * FROM processing_logs
      WHERE document_id = $1
      ORDER BY created_at;
    `;
    const result = await pool.query(query, [documentId]);
    return result.rows;
  }
}

module.exports = ProcessingLogModel;

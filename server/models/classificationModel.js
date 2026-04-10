const { pool } = require('../config/database');

class ClassificationModel {
  // Save classification result
  static async create({ documentId, docType, confidence, modelUsed }) {
    const query = `
      INSERT INTO classifications (document_id, doc_type, confidence, model_used)
      VALUES ($1, $2, $3, $4)
      RETURNING *;
    `;
    const values = [documentId, docType, confidence, modelUsed];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Get classification distribution
  static async getDistribution() {
    const query = `
      SELECT doc_type, COUNT(*) as count,
             ROUND(AVG(confidence)::numeric, 4) as avg_confidence
      FROM classifications
      GROUP BY doc_type
      ORDER BY count DESC;
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  // Get classification by document
  static async getByDocumentId(documentId) {
    const query = `SELECT * FROM classifications WHERE document_id = $1;`;
    const result = await pool.query(query, [documentId]);
    return result.rows[0];
  }
}

module.exports = ClassificationModel;

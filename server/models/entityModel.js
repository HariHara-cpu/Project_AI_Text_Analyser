const { pool } = require('../config/database');

class EntityModel {
  // Save extracted entities (batch)
  static async createMany(documentId, entities) {
    if (!entities || entities.length === 0) return [];

    const values = [];
    const placeholders = [];
    let paramIndex = 1;

    for (const entity of entities) {
      placeholders.push(
        `($${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++})`
      );
      values.push(
        documentId,
        entity.entityType,
        entity.entityValue,
        entity.confidence || null,
        entity.metadata ? JSON.stringify(entity.metadata) : null
      );
    }

    const query = `
      INSERT INTO extracted_entities (document_id, entity_type, entity_value, confidence, metadata)
      VALUES ${placeholders.join(', ')}
      RETURNING *;
    `;

    const result = await pool.query(query, values);
    return result.rows;
  }

  // Get entities by document
  static async getByDocumentId(documentId) {
    const query = `
      SELECT * FROM extracted_entities
      WHERE document_id = $1
      ORDER BY entity_type, extracted_at;
    `;
    const result = await pool.query(query, [documentId]);
    return result.rows;
  }

  // Get entity type distribution across all documents
  static async getTypeDistribution() {
    const query = `
      SELECT entity_type, COUNT(*) as count
      FROM extracted_entities
      GROUP BY entity_type
      ORDER BY count DESC;
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  // Get recent entities
  static async getRecent(limit = 20) {
    const query = `
      SELECT e.*, d.original_filename
      FROM extracted_entities e
      JOIN documents d ON e.document_id = d.id
      ORDER BY e.extracted_at DESC
      LIMIT $1;
    `;
    const result = await pool.query(query, [limit]);
    return result.rows;
  }
}

module.exports = EntityModel;

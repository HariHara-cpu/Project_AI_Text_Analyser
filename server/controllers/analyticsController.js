const DocumentModel = require('../models/documentModel');
const ClassificationModel = require('../models/classificationModel');
const EntityModel = require('../models/entityModel');
const { pool } = require('../config/database');

class AnalyticsController {
  /**
   * GET /api/analytics/overview
   * Get overview statistics for the dashboard
   */
  static async getOverview(req, res) {
    try {
      const [
        totalCount,
        statusCounts,
        classificationDist,
        entityDist,
      ] = await Promise.all([
        DocumentModel.getTotalCount(),
        DocumentModel.getCountByStatus(),
        ClassificationModel.getDistribution(),
        EntityModel.getTypeDistribution(),
      ]);

      // Calculate avg processing time
      const avgQuery = `
        SELECT
          ROUND(AVG(processing_time_ms)::numeric, 0) as avg_processing_time,
          ROUND(AVG(file_size)::numeric, 0) as avg_file_size
        FROM documents
        WHERE status = 'completed';
      `;
      const avgResult = await pool.query(avgQuery);
      const avgStats = avgResult.rows[0] || {};

      res.json({
        totalDocuments: totalCount,
        statusDistribution: statusCounts,
        classificationDistribution: classificationDist,
        entityTypeDistribution: entityDist,
        averageProcessingTime: parseInt(avgStats.avg_processing_time) || 0,
        averageFileSize: parseInt(avgStats.avg_file_size) || 0,
      });
    } catch (error) {
      console.error('Analytics overview error:', error);
      res.status(500).json({ error: 'Failed to fetch analytics' });
    }
  }

  /**
   * GET /api/analytics/timeline
   * Get document processing timeline (last 30 days)
   */
  static async getTimeline(req, res) {
    try {
      const query = `
        SELECT
          DATE(upload_date) as date,
          COUNT(*) as count,
          COUNT(*) FILTER (WHERE status = 'completed') as completed,
          COUNT(*) FILTER (WHERE status = 'failed') as failed
        FROM documents
        WHERE upload_date >= NOW() - INTERVAL '30 days'
        GROUP BY DATE(upload_date)
        ORDER BY date;
      `;
      const result = await pool.query(query);
      res.json(result.rows);
    } catch (error) {
      console.error('Timeline error:', error);
      res.status(500).json({ error: 'Failed to fetch timeline' });
    }
  }

  /**
   * GET /api/analytics/recent-entities
   * Get recently extracted entities
   */
  static async getRecentEntities(req, res) {
    try {
      const limit = parseInt(req.query.limit) || 20;
      const entities = await EntityModel.getRecent(limit);
      res.json(entities);
    } catch (error) {
      console.error('Recent entities error:', error);
      res.status(500).json({ error: 'Failed to fetch recent entities' });
    }
  }
}

module.exports = AnalyticsController;

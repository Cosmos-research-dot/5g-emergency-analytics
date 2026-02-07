const express = require('express');
const router = express.Router();
const pool = require('../database/pool');
const redis = require('../cache/redis');
const logger = require('../utils/logger');

// Health Check
router.get('/', async (req, res, next) => {
  try {
    // Test database
    const dbResult = await pool.query('SELECT NOW()');
    
    // Test Redis
    const redisStatus = await redis.ping();

    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: {
        status: dbResult.rows.length > 0 ? 'connected' : 'error',
        responseTime: 'ok'
      },
      redis: {
        status: redisStatus === 'PONG' ? 'connected' : 'error'
      },
      uptime: process.uptime()
    };

    res.json(health);
  } catch (error) {
    logger.error('Health check error:', error);
    res.status(503).json({
      status: 'unhealthy',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Data Quality Check
router.get('/data-quality', async (req, res, next) => {
  try {
    const checks = {
      timestamp: new Date().toISOString(),
      checks: []
    };

    // Check response times completeness
    const responseTimeCheck = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE dispatch_to_onscene_min IS NOT NULL) as complete
      FROM mv_response_times
      WHERE response_date >= CURRENT_DATE - INTERVAL '7 days'
    `);
    const rtRow = responseTimeCheck.rows[0];
    checks.checks.push({
      metric: 'Response Times',
      completeness_percent: rtRow.total > 0 ? (rtRow.complete / rtRow.total * 100).toFixed(2) : 0,
      total_records: rtRow.total
    });

    // Check patient outcomes
    const patientCheck = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE in_hospital_mortality IS NOT NULL) as complete
      FROM patient_outcomes
      WHERE DATE(admission_time) >= CURRENT_DATE - INTERVAL '7 days'
    `);
    const poRow = patientCheck.rows[0];
    checks.checks.push({
      metric: 'Patient Outcomes',
      completeness_percent: poRow.total > 0 ? (poRow.complete / poRow.total * 100).toFixed(2) : 0,
      total_records: poRow.total
    });

    // Check network metrics
    const networkCheck = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE latency_ms IS NOT NULL) as complete
      FROM network_metrics
      WHERE timestamp >= NOW() - INTERVAL '7 days'
    `);
    const nmRow = networkCheck.rows[0];
    checks.checks.push({
      metric: 'Network Metrics',
      completeness_percent: nmRow.total > 0 ? (nmRow.complete / nmRow.total * 100).toFixed(2) : 0,
      total_records: nmRow.total
    });

    // Overall quality score
    const overallScore = checks.checks.reduce((sum, check) => sum + parseFloat(check.completeness_percent), 0) / checks.checks.length;
    checks.overall_quality_score = parseFloat(overallScore.toFixed(2));
    checks.data_quality_status = overallScore >= 95 ? 'excellent' : overallScore >= 85 ? 'good' : 'needs_attention';

    // Save to database
    await pool.query(`
      INSERT INTO data_quality_logs (check_type, table_name, total_records, completeness_percent, issue_details)
      VALUES ($1, $2, $3, $4, $5)
    `, [
      'daily_check',
      'all',
      checks.checks.reduce((sum, c) => sum + c.total_records, 0),
      checks.overall_quality_score,
      JSON.stringify(checks.checks)
    ]);

    res.json(checks);
  } catch (error) {
    logger.error('Data quality check error:', error);
    next(error);
  }
});

module.exports = router;

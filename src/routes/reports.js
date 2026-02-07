const express = require('express');
const router = express.Router();
const reportGenerator = require('../reporting/generator');
const pool = require('../database/pool');
const logger = require('../utils/logger');

// Generate Daily Report
router.post('/generate/daily', async (req, res, next) => {
  try {
    const { date, formats = ['excel', 'pdf'], email_recipients = [] } = req.body;

    const result = await reportGenerator.generateDailyReport({
      date,
      formats
    });

    if (email_recipients.length > 0) {
      const filename = result.filename + '.xlsx';
      await reportGenerator.sendReportEmail(email_recipients, filename, 'Daily Report');
    }

    res.json({
      success: true,
      message: 'Daily report generated successfully',
      ...result
    });
  } catch (error) {
    logger.error('Error generating daily report:', error);
    next(error);
  }
});

// Generate Weekly Report
router.post('/generate/weekly', async (req, res, next) => {
  try {
    const { date, formats = ['excel', 'pdf'], email_recipients = [] } = req.body;

    const result = await reportGenerator.generateWeeklyReport({
      date,
      formats
    });

    if (email_recipients.length > 0) {
      const filename = result.filename + '.xlsx';
      await reportGenerator.sendReportEmail(email_recipients, filename, 'Weekly Report');
    }

    res.json({
      success: true,
      message: 'Weekly report generated successfully',
      ...result
    });
  } catch (error) {
    logger.error('Error generating weekly report:', error);
    next(error);
  }
});

// Generate Monthly Report
router.post('/generate/monthly', async (req, res, next) => {
  try {
    const { date, formats = ['excel', 'pdf'], email_recipients = [] } = req.body;

    const result = await reportGenerator.generateMonthlyReport({
      date,
      formats
    });

    if (email_recipients.length > 0) {
      const filename = result.filename + '.xlsx';
      await reportGenerator.sendReportEmail(email_recipients, filename, 'Monthly Report');
    }

    res.json({
      success: true,
      message: 'Monthly report generated successfully',
      ...result
    });
  } catch (error) {
    logger.error('Error generating monthly report:', error);
    next(error);
  }
});

// List Generated Reports
router.get('/generated', async (req, res, next) => {
  try {
    const { limit = 50, offset = 0 } = req.query;

    const result = await pool.query(`
      SELECT 
        id,
        report_type,
        report_name,
        report_period_start,
        report_period_end,
        file_format,
        file_size_bytes,
        created_at,
        download_count
      FROM generated_reports
      ORDER BY created_at DESC
      LIMIT $1 OFFSET $2
    `, [limit, offset]);

    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching generated reports:', error);
    next(error);
  }
});

// Get Report Details
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT * FROM generated_reports WHERE id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Error fetching report:', error);
    next(error);
  }
});

// Download Report
router.get('/:id/download', async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT file_path, file_format FROM generated_reports WHERE id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }

    const filePath = result.rows[0].file_path;

    // Update download count
    await pool.query(`
      UPDATE generated_reports SET download_count = download_count + 1 WHERE id = $1
    `, [id]);

    res.download(filePath);
  } catch (error) {
    logger.error('Error downloading report:', error);
    next(error);
  }
});

module.exports = router;

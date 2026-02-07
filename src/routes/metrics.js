const express = require('express');
const router = express.Router();
const analyticsEngine = require('../analytics/engine');
const logger = require('../utils/logger');

// Response Time Metrics
router.get('/response-time', async (req, res, next) => {
  try {
    const filters = {
      station_id: req.query.station_id,
      start_date: req.query.start_date,
      end_date: req.query.end_date
    };

    const data = await analyticsEngine.getResponseTimeAnalytics(filters);
    res.json(data);
  } catch (error) {
    logger.error('Error fetching response time metrics:', error);
    next(error);
  }
});

// Patient Outcome Metrics
router.get('/patient-outcomes', async (req, res, next) => {
  try {
    const filters = {
      hospital_id: req.query.hospital_id,
      condition: req.query.condition,
      start_date: req.query.start_date
    };

    const data = await analyticsEngine.getPatientOutcomeMetrics(filters);
    res.json(data);
  } catch (error) {
    logger.error('Error fetching patient outcome metrics:', error);
    next(error);
  }
});

// Network Performance Metrics
router.get('/network-performance', async (req, res, next) => {
  try {
    const filters = {
      network_type: req.query.network_type,
      ambulance_id: req.query.ambulance_id,
      start_time: req.query.start_time
    };

    const data = await analyticsEngine.getNetworkPerformanceMetrics(filters);
    res.json(data);
  } catch (error) {
    logger.error('Error fetching network performance metrics:', error);
    next(error);
  }
});

// Fleet Utilization
router.get('/fleet-utilization', async (req, res, next) => {
  try {
    const data = await analyticsEngine.buildFleetUtilizationMetrics();
    res.json(data);
  } catch (error) {
    logger.error('Error fetching fleet utilization:', error);
    next(error);
  }
});

// Hospital Capacity
router.get('/hospital-capacity', async (req, res, next) => {
  try {
    const data = await analyticsEngine.buildCapacityMetrics();
    res.json(data);
  } catch (error) {
    logger.error('Error fetching hospital capacity:', error);
    next(error);
  }
});

module.exports = router;

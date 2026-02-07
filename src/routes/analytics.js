const express = require('express');
const router = express.Router();
const pool = require('../database/pool');
const logger = require('../utils/logger');

// Response Time Trends (Hourly, Daily, Weekly, Monthly)
router.get('/response-time-trends', async (req, res, next) => {
  try {
    const { period = 'daily' } = req.query;

    let groupBy = 'DATE(response_start_time)';
    if (period === 'hourly') {
      groupBy = "DATE_TRUNC('hour', response_start_time)";
    } else if (period === 'weekly') {
      groupBy = "DATE_TRUNC('week', response_start_time)";
    } else if (period === 'monthly') {
      groupBy = "DATE_TRUNC('month', response_start_time)";
    }

    const query = `
      SELECT 
        ${groupBy} as period,
        COALESCE(AVG(dispatch_to_onscene_min), 0) as avg_dispatch,
        COALESCE(AVG(onscene_to_transport_min), 0) as avg_onscene,
        COALESCE(AVG(transport_to_hospital_min), 0) as avg_transport,
        COALESCE(AVG(total_response_min), 0) as avg_total,
        COUNT(*) as call_count
      FROM mv_response_times
      WHERE response_date >= CURRENT_DATE - INTERVAL '90 days'
      GROUP BY period
      ORDER BY period DESC
    `;

    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching response time trends:', error);
    next(error);
  }
});

// Station Comparison
router.get('/station-comparison', async (req, res, next) => {
  try {
    const query = `
      SELECT 
        s.name as station,
        s.latitude,
        s.longitude,
        COUNT(DISTINCT r.id) as total_calls,
        COALESCE(AVG(rt.dispatch_to_onscene_min), 0) as avg_dispatch_time,
        COALESCE(AVG(rt.total_response_min), 0) as avg_total_response,
        COUNT(DISTINCT r.ambulance_id) as ambulances,
        COALESCE(AVG(s2.total_shifts), 0) as avg_shifts_per_ambulance
      FROM ambulance_stations s
      LEFT JOIN responses r ON s.id = r.station_id AND DATE(r.response_start_time) >= CURRENT_DATE - INTERVAL '30 days'
      LEFT JOIN mv_response_times rt ON r.id = rt.response_id
      LEFT JOIN (
        SELECT ambulance_id, COUNT(*) as total_shifts
        FROM ambulance_shifts
        WHERE shift_start >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY ambulance_id
      ) s2 ON s.id = (SELECT station_id FROM ambulances WHERE id = s2.ambulance_id)
      WHERE s.active = true
      GROUP BY s.id, s.name, s.latitude, s.longitude
      ORDER BY avg_total_response ASC
    `;

    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching station comparison:', error);
    next(error);
  }
});

// Hospital Comparison
router.get('/hospital-comparison', async (req, res, next) => {
  try {
    const query = `
      SELECT 
        h.name as hospital,
        h.latitude,
        h.longitude,
        h.total_beds,
        h.icu_beds,
        COUNT(DISTINCT po.patient_id) as total_admissions,
        COALESCE(ROUND(100 - (SUM(CASE WHEN po.in_hospital_mortality = true THEN 1 ELSE 0 END)::NUMERIC / 
          NULLIF(COUNT(DISTINCT po.patient_id), 0) * 100), 2), 100) as survival_rate,
        COALESCE(ROUND(SUM(CASE WHEN po.icu_admission = true THEN 1 ELSE 0 END)::NUMERIC / 
          NULLIF(COUNT(DISTINCT po.patient_id), 0) * 100, 2), 0) as icu_admission_rate,
        COALESCE(AVG(EXTRACT(DAY FROM (po.discharge_time - po.admission_time))), 0) as avg_los_days,
        COALESCE(AVG(po.satisfaction_score), 0) as avg_satisfaction,
        COALESCE(AVG(hc.bed_utilization_percent), 0) as avg_bed_utilization
      FROM hospitals h
      LEFT JOIN patient_outcomes po ON h.id = po.hospital_id 
        AND DATE(po.admission_time) >= CURRENT_DATE - INTERVAL '30 days'
      LEFT JOIN hospital_capacity hc ON h.id = hc.hospital_id 
        AND hc.timestamp >= CURRENT_DATE - INTERVAL '30 days'
      WHERE h.active = true
      GROUP BY h.id, h.name, h.latitude, h.longitude, h.total_beds, h.icu_beds
      ORDER BY survival_rate DESC
    `;

    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching hospital comparison:', error);
    next(error);
  }
});

// Geographic Heatmap (Response times by location)
router.get('/heatmap/response-times', async (req, res, next) => {
  try {
    const query = `
      SELECT 
        ec.latitude,
        ec.longitude,
        COALESCE(AVG(rt.total_response_min), 0) as avg_response_time,
        COUNT(DISTINCT ec.id) as call_count
      FROM emergency_calls ec
      LEFT JOIN responses r ON ec.id = r.call_id
      LEFT JOIN mv_response_times rt ON r.id = rt.response_id
      WHERE ec.latitude IS NOT NULL 
        AND ec.longitude IS NOT NULL
        AND ec.reported_at >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY ec.latitude, ec.longitude
      HAVING COUNT(DISTINCT ec.id) >= 5
    `;

    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching heatmap data:', error);
    next(error);
  }
});

// 5G vs 4G Impact Analysis
router.get('/5g-impact-analysis', async (req, res, next) => {
  try {
    const query = `
      SELECT 
        network_type,
        COUNT(*) as total_calls,
        COALESCE(AVG(dispatch_to_onscene_min), 0) as avg_dispatch,
        COALESCE(AVG(onscene_to_transport_min), 0) as avg_onscene,
        COALESCE(AVG(transport_to_hospital_min), 0) as avg_transport,
        COALESCE(AVG(total_response_min), 0) as avg_total_response,
        COALESCE((
          SELECT ROUND(100 - (SUM(CASE WHEN po.in_hospital_mortality = true THEN 1 ELSE 0 END)::NUMERIC / 
            NULLIF(COUNT(DISTINCT po.patient_id), 0) * 100), 2)
          FROM patient_outcomes po
          JOIN responses r ON r.call_id = po.patient_id
          WHERE r.network_type = mv_response_times.network_type
        ), 0) as survival_rate
      FROM mv_response_times
      WHERE response_date >= CURRENT_DATE - INTERVAL '60 days'
      GROUP BY network_type
      ORDER BY avg_total_response ASC
    `;

    const result = await pool.query(query);
    
    // Calculate improvements
    const networkTypes = result.rows;
    let improvements = {};
    if (networkTypes.length >= 2) {
      const baseline = networkTypes.find(n => n.network_type === '4G') || networkTypes[networkTypes.length - 1];
      networkTypes.forEach(nt => {
        if (nt.network_type !== baseline.network_type) {
          improvements[nt.network_type] = {
            response_time_improvement_percent: baseline.avg_total_response > 0 ?
              ((baseline.avg_total_response - nt.avg_total_response) / baseline.avg_total_response * 100).toFixed(2) : 0,
            survival_rate_improvement_percent: baseline.survival_rate > 0 ?
              ((nt.survival_rate - baseline.survival_rate) / baseline.survival_rate * 100).toFixed(2) : 0
          };
        }
      });
    }

    res.json({
      networks: result.rows,
      improvements: improvements
    });
  } catch (error) {
    logger.error('Error fetching 5G impact analysis:', error);
    next(error);
  }
});

// Predictive Analytics - Demand Forecast
router.get('/forecast/demand', async (req, res, next) => {
  try {
    const query = `
      SELECT 
        forecast_date,
        hour_of_day,
        predicted_calls,
        confidence_percent
      FROM demand_forecasts
      WHERE forecast_date >= CURRENT_DATE
      ORDER BY forecast_date, hour_of_day
      LIMIT 168
    `;

    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching demand forecast:', error);
    next(error);
  }
});

// Predictive Analytics - Hospital Capacity Forecast
router.get('/forecast/capacity', async (req, res, next) => {
  try {
    const { hospital_id } = req.query;

    let query = `
      SELECT 
        hospital_id,
        forecast_timestamp,
        predicted_occupancy_percent,
        confidence_percent
      FROM capacity_forecasts
      WHERE forecast_timestamp >= NOW()
    `;

    const params = [];
    if (hospital_id) {
      query += ` AND hospital_id = $1`;
      params.push(hospital_id);
    }

    query += ` ORDER BY forecast_timestamp LIMIT 168`;

    const result = await pool.query(query, params.length > 0 ? params : undefined);
    res.json(result.rows);
  } catch (error) {
    logger.error('Error fetching capacity forecast:', error);
    next(error);
  }
});

module.exports = router;

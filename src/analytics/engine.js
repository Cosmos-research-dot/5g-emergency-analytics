const pool = require('../database/pool');
const redis = require('../cache/redis');
const logger = require('../utils/logger');
const moment = require('moment');

class AnalyticsEngine {
  constructor() {
    this.metrics = {};
    this.cachePrefix = 'analytics:';
  }

  async initialize() {
    logger.info('Initializing Analytics Engine');
    await this.buildResponseTimeMetrics();
    await this.buildPatientOutcomeMetrics();
    await this.buildNetworkPerformanceMetrics();
    await this.buildFleetUtilizationMetrics();
    await this.buildCapacityMetrics();
    logger.info('Analytics Engine initialized');
  }

  // ===== RESPONSE TIME ANALYTICS =====
  async buildResponseTimeMetrics() {
    try {
      const query = `
        SELECT 
          dispatch_to_onscene_min,
          onscene_to_transport_min,
          transport_to_hospital_min,
          total_response_min,
          response_date,
          response_hour,
          station_id,
          network_type,
          COUNT(*) as count
        FROM mv_response_times
        WHERE response_date >= NOW()::DATE - INTERVAL '30 days'
        GROUP BY dispatch_to_onscene_min, onscene_to_transport_min, 
                 transport_to_hospital_min, total_response_min,
                 response_date, response_hour, station_id, network_type
      `;

      const result = await pool.query(query);
      this.metrics.responseTime = result.rows;

      // Cache for 1 hour
      await redis.setAsync(
        `${this.cachePrefix}response_times`,
        result.rows,
        3600
      );

      return result.rows;
    } catch (error) {
      logger.error('Error building response time metrics:', error);
      throw error;
    }
  }

  async getResponseTimeAnalytics(filters = {}) {
    const cacheKey = `${this.cachePrefix}response_time_${JSON.stringify(filters)}`;
    const cached = await redis.getAsync(cacheKey);
    
    if (cached) return JSON.parse(cached);

    const query = `
      SELECT 
        rt.dispatch_to_onscene_min,
        rt.onscene_to_transport_min,
        rt.transport_to_hospital_min,
        rt.total_response_min,
        a.call_sign as ambulance,
        s.name as station,
        rt.response_date,
        EXTRACT(HOUR FROM rt.response_start_time) as hour,
        rt.network_type
      FROM mv_response_times rt
      JOIN ambulances a ON rt.ambulance_id = a.id
      JOIN ambulance_stations s ON rt.station_id = s.id
      WHERE 1=1
        ${filters.station_id ? 'AND rt.station_id = $1' : ''}
        ${filters.start_date ? 'AND rt.response_date >= $' + (filters.station_id ? '2' : '1') : ''}
        ${filters.end_date ? 'AND rt.response_date <= $' + (filters.station_id && filters.start_date ? '3' : filters.station_id || filters.start_date ? '2' : '1') : ''}
      ORDER BY rt.response_date DESC, rt.response_start_time DESC
      LIMIT 1000
    `;

    const params = [];
    if (filters.station_id) params.push(filters.station_id);
    if (filters.start_date) params.push(filters.start_date);
    if (filters.end_date) params.push(filters.end_date);

    const result = await pool.query(query, params.length > 0 ? params : undefined);

    // Calculate aggregates
    const analytics = {
      records: result.rows,
      aggregates: {
        avg_dispatch_to_onscene: this.average(result.rows, 'dispatch_to_onscene_min'),
        avg_onscene_to_transport: this.average(result.rows, 'onscene_to_transport_min'),
        avg_transport_to_hospital: this.average(result.rows, 'transport_to_hospital_min'),
        avg_total_response: this.average(result.rows, 'total_response_min'),
        percentile_90_total_response: this.percentile(result.rows.map(r => r.total_response_min), 90)
      },
      distribution: this.calculateDistribution(result.rows, 'total_response_min', 5) // 5-minute buckets
    };

    await redis.setAsync(cacheKey, analytics, 3600);
    return analytics;
  }

  // ===== PATIENT OUTCOME METRICS =====
  async buildPatientOutcomeMetrics() {
    try {
      const query = `
        SELECT 
          COUNT(*) as total_patients,
          SUM(CASE WHEN in_hospital_mortality = true THEN 1 ELSE 0 END)::FLOAT / 
            COUNT(*) as mortality_rate,
          SUM(CASE WHEN icu_admission = true THEN 1 ELSE 0 END)::FLOAT / 
            COUNT(*) as icu_admission_rate,
          SUM(CASE WHEN readmission_30_days = true THEN 1 ELSE 0 END)::FLOAT / 
            COUNT(*) as readmission_rate_30_day,
          AVG(los_days) as avg_length_of_stay,
          AVG(satisfaction_score) as avg_satisfaction,
          AVG(apache_score) as avg_apache,
          AVG(sofa_score) as avg_sofa,
          admission_date
        FROM mv_patient_outcomes_summary
        WHERE admission_date >= NOW()::DATE - INTERVAL '30 days'
        GROUP BY admission_date
      `;

      const result = await pool.query(query);
      this.metrics.patientOutcomes = result.rows;

      await redis.setAsync(
        `${this.cachePrefix}patient_outcomes`,
        result.rows,
        3600
      );

      return result.rows;
    } catch (error) {
      logger.error('Error building patient outcome metrics:', error);
      throw error;
    }
  }

  async getPatientOutcomeMetrics(filters = {}) {
    const query = `
      SELECT 
        po.patient_id,
        p.age,
        p.gender,
        p.primary_condition,
        po.hospital_id,
        h.name as hospital,
        po.admission_time,
        po.discharge_time,
        po.icu_admission,
        po.in_hospital_mortality,
        po.readmission_30_days,
        po.satisfaction_score,
        po.apache_score,
        po.sofa_score,
        EXTRACT(DAY FROM (po.discharge_time - po.admission_time)) as los_days
      FROM patient_outcomes po
      JOIN patients p ON po.patient_id = p.id
      LEFT JOIN hospitals h ON po.hospital_id = h.id
      WHERE 1=1
        ${filters.hospital_id ? 'AND po.hospital_id = $1' : ''}
        ${filters.condition ? 'AND p.primary_condition = $' + (filters.hospital_id ? '2' : '1') : ''}
        ${filters.start_date ? 'AND po.admission_time >= $' + (filters.hospital_id && filters.condition ? '3' : filters.hospital_id || filters.condition ? '2' : '1') : ''}
      ORDER BY po.admission_time DESC
      LIMIT 1000
    `;

    const params = [];
    if (filters.hospital_id) params.push(filters.hospital_id);
    if (filters.condition) params.push(filters.condition);
    if (filters.start_date) params.push(filters.start_date);

    const result = await pool.query(query, params.length > 0 ? params : undefined);

    return {
      records: result.rows,
      aggregates: {
        total_patients: result.rows.length,
        survival_rate: 1 - (result.rows.filter(r => r.in_hospital_mortality).length / result.rows.length || 0),
        icu_admission_rate: result.rows.filter(r => r.icu_admission).length / result.rows.length || 0,
        readmission_rate_30_day: result.rows.filter(r => r.readmission_30_days).length / result.rows.length || 0,
        avg_los_days: this.average(result.rows, 'los_days'),
        avg_satisfaction: this.average(result.rows, 'satisfaction_score'),
        avg_apache: this.average(result.rows, 'apache_score'),
        avg_sofa: this.average(result.rows, 'sofa_score')
      }
    };
  }

  // ===== NETWORK PERFORMANCE METRICS =====
  async buildNetworkPerformanceMetrics() {
    try {
      const query = `
        SELECT 
          network_type,
          AVG(avg_latency_ms) as avg_latency,
          MAX(max_latency_ms) as max_latency,
          AVG(avg_packet_loss) as avg_packet_loss,
          AVG(avg_throughput) as avg_throughput,
          AVG(avg_video_lag) as avg_video_lag,
          metric_date,
          COUNT(*) as sample_count
        FROM mv_network_performance_summary
        WHERE metric_date >= NOW()::DATE - INTERVAL '30 days'
        GROUP BY network_type, metric_date
        ORDER BY metric_date DESC
      `;

      const result = await pool.query(query);
      this.metrics.networkPerformance = result.rows;

      await redis.setAsync(
        `${this.cachePrefix}network_performance`,
        result.rows,
        1800
      );

      return result.rows;
    } catch (error) {
      logger.error('Error building network performance metrics:', error);
      throw error;
    }
  }

  async getNetworkPerformanceMetrics(filters = {}) {
    const query = `
      SELECT 
        nm.response_id,
        nm.ambulance_id,
        nm.network_type,
        nm.latency_ms,
        nm.jitter_ms,
        nm.packet_loss_percent,
        nm.throughput_mbps,
        nm.signal_strength_dbm,
        nm.video_bitrate_kbps,
        nm.video_lag_ms,
        nm.connection_stability_percent,
        nm.timestamp
      FROM network_metrics nm
      WHERE 1=1
        ${filters.network_type ? 'AND nm.network_type = $1' : ''}
        ${filters.ambulance_id ? 'AND nm.ambulance_id = $' + (filters.network_type ? '2' : '1') : ''}
        ${filters.start_time ? 'AND nm.timestamp >= $' + (filters.network_type && filters.ambulance_id ? '3' : filters.network_type || filters.ambulance_id ? '2' : '1') : ''}
      ORDER BY nm.timestamp DESC
      LIMIT 10000
    `;

    const params = [];
    if (filters.network_type) params.push(filters.network_type);
    if (filters.ambulance_id) params.push(filters.ambulance_id);
    if (filters.start_time) params.push(filters.start_time);

    const result = await pool.query(query, params.length > 0 ? params : undefined);

    // Compare 4G vs 5G vs URLLC
    const byNetworkType = {};
    result.rows.forEach(row => {
      if (!byNetworkType[row.network_type]) {
        byNetworkType[row.network_type] = [];
      }
      byNetworkType[row.network_type].push(row);
    });

    const networkComparison = {};
    for (const [networkType, metrics] of Object.entries(byNetworkType)) {
      networkComparison[networkType] = {
        avg_latency_ms: this.average(metrics, 'latency_ms'),
        avg_packet_loss: this.average(metrics, 'packet_loss_percent'),
        avg_throughput_mbps: this.average(metrics, 'throughput_mbps'),
        avg_video_lag_ms: this.average(metrics, 'video_lag_ms'),
        connection_reliability_percent: this.average(metrics, 'connection_stability_percent'),
        sample_count: metrics.length
      };
    }

    return {
      records: result.rows,
      networkComparison,
      latencyTrend: this.calculateTrend(result.rows, 'latency_ms')
    };
  }

  // ===== FLEET UTILIZATION METRICS =====
  async buildFleetUtilizationMetrics() {
    try {
      const query = `
        SELECT 
          a.id as ambulance_id,
          a.call_sign,
          COUNT(s.id) as total_shifts,
          SUM(CASE WHEN s.shift_end IS NOT NULL THEN 
            EXTRACT(EPOCH FROM (s.shift_end - s.shift_start))/3600 
          ELSE 
            EXTRACT(EPOCH FROM (NOW() - s.shift_start))/3600 
          END) as total_hours,
          SUM(s.total_calls) as total_calls,
          SUM(s.total_miles) as total_miles
        FROM ambulances a
        LEFT JOIN ambulance_shifts s ON a.id = s.ambulance_id 
          AND s.shift_start >= NOW() - INTERVAL '30 days'
        WHERE a.active = true
        GROUP BY a.id, a.call_sign
      `;

      const result = await pool.query(query);
      this.metrics.fleetUtilization = result.rows;

      await redis.setAsync(
        `${this.cachePrefix}fleet_utilization`,
        result.rows,
        3600
      );

      return result.rows;
    } catch (error) {
      logger.error('Error building fleet utilization metrics:', error);
      throw error;
    }
  }

  // ===== HOSPITAL CAPACITY METRICS =====
  async buildCapacityMetrics() {
    try {
      const query = `
        SELECT 
          h.id as hospital_id,
          h.name,
          hc.timestamp,
          hc.bed_utilization_percent,
          hc.ed_wait_time_minutes,
          hc.icu_utilization_percent,
          hc.overflow_state
        FROM hospitals h
        LEFT JOIN hospital_capacity hc ON h.id = hc.hospital_id
        WHERE hc.timestamp >= NOW() - INTERVAL '24 hours'
        ORDER BY h.id, hc.timestamp DESC
      `;

      const result = await pool.query(query);
      this.metrics.hospitalCapacity = result.rows;

      await redis.setAsync(
        `${this.cachePrefix}hospital_capacity`,
        result.rows,
        900
      );

      return result.rows;
    } catch (error) {
      logger.error('Error building hospital capacity metrics:', error);
      throw error;
    }
  }

  // ===== HELPER METHODS =====
  average(arr, key) {
    if (arr.length === 0) return 0;
    const sum = arr.reduce((acc, obj) => acc + (parseFloat(obj[key]) || 0), 0);
    return parseFloat((sum / arr.length).toFixed(2));
  }

  percentile(arr, p) {
    if (arr.length === 0) return 0;
    const sorted = arr.sort((a, b) => a - b);
    const index = Math.ceil((p / 100) * sorted.length) - 1;
    return parseFloat(sorted[index].toFixed(2));
  }

  calculateDistribution(arr, key, bucketSize) {
    const values = arr.map(obj => parseFloat(obj[key])).filter(v => !isNaN(v));
    const min = Math.min(...values);
    const max = Math.max(...values);
    const distribution = {};

    for (let i = Math.floor(min); i <= Math.ceil(max); i += bucketSize) {
      const bucketLabel = `${i}-${i + bucketSize}`;
      distribution[bucketLabel] = values.filter(v => v >= i && v < i + bucketSize).length;
    }

    return distribution;
  }

  calculateTrend(arr, key) {
    if (arr.length < 2) return 0;
    const first = parseFloat(arr[0][key]);
    const last = parseFloat(arr[arr.length - 1][key]);
    return parseFloat(((last - first) / first * 100).toFixed(2));
  }
}

module.exports = new AnalyticsEngine();

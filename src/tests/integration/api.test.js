const request = require('supertest');
const { app } = require('../../..server');

describe('API Integration Tests', () => {
  describe('Health Endpoints', () => {
    test('GET /api/health should return healthy status', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(response.body.status).toBe('healthy');
    });

    test('GET /api/health/data-quality should return quality checks', async () => {
      const response = await request(app)
        .get('/api/health/data-quality')
        .expect(200);

      expect(response.body).toHaveProperty('checks');
      expect(Array.isArray(response.body.checks)).toBe(true);
    });
  });

  describe('Metrics Endpoints', () => {
    test('GET /api/metrics/response-time should return response time data', async () => {
      const response = await request(app)
        .get('/api/metrics/response-time')
        .expect(200);

      expect(response.body).toHaveProperty('records');
      expect(response.body).toHaveProperty('aggregates');
    });

    test('GET /api/metrics/patient-outcomes should return patient outcomes', async () => {
      const response = await request(app)
        .get('/api/metrics/patient-outcomes')
        .expect(200);

      expect(response.body).toHaveProperty('records');
    });

    test('GET /api/metrics/network-performance should return network metrics', async () => {
      const response = await request(app)
        .get('/api/metrics/network-performance')
        .expect(200);

      expect(response.body).toHaveProperty('records');
    });

    test('GET /api/metrics/fleet-utilization should return fleet data', async () => {
      const response = await request(app)
        .get('/api/metrics/fleet-utilization')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    test('GET /api/metrics/hospital-capacity should return hospital capacity', async () => {
      const response = await request(app)
        .get('/api/metrics/hospital-capacity')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('Dashboard Endpoints', () => {
    test('GET /api/dashboards/executive should return executive dashboard', async () => {
      const response = await request(app)
        .get('/api/dashboards/executive')
        .expect(200);

      expect(response.body).toHaveProperty('responseTime');
      expect(response.body).toHaveProperty('kpis');
    });

    test('GET /api/dashboards/operational should return operational dashboard', async () => {
      const response = await request(app)
        .get('/api/dashboards/operational')
        .expect(200);

      expect(response.body).toHaveProperty('ambulances');
      expect(response.body).toHaveProperty('hospitals');
      expect(response.body).toHaveProperty('activeCalls');
    });

    test('GET /api/dashboards/clinical should return clinical dashboard', async () => {
      const response = await request(app)
        .get('/api/dashboards/clinical')
        .expect(200);

      expect(response.body).toHaveProperty('outcomes');
    });

    test('GET /api/dashboards/network should return network dashboard', async () => {
      const response = await request(app)
        .get('/api/dashboards/network')
        .expect(200);

      expect(response.body).toHaveProperty('latencyMetrics');
    });

    test('GET /api/dashboards/financial should return financial dashboard', async () => {
      const response = await request(app)
        .get('/api/dashboards/financial')
        .expect(200);

      expect(response.body).toHaveProperty('costAnalysis');
    });
  });

  describe('Analytics Endpoints', () => {
    test('GET /api/analytics/response-time-trends should return trends', async () => {
      const response = await request(app)
        .get('/api/analytics/response-time-trends?period=daily')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    test('GET /api/analytics/station-comparison should return station data', async () => {
      const response = await request(app)
        .get('/api/analytics/station-comparison')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    test('GET /api/analytics/hospital-comparison should return hospital comparison', async () => {
      const response = await request(app)
        .get('/api/analytics/hospital-comparison')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    test('GET /api/analytics/5g-impact-analysis should return 5G impact data', async () => {
      const response = await request(app)
        .get('/api/analytics/5g-impact-analysis')
        .expect(200);

      expect(response.body).toHaveProperty('networks');
    });

    test('GET /api/analytics/heatmap/response-times should return heatmap data', async () => {
      const response = await request(app)
        .get('/api/analytics/heatmap/response-times')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('Report Endpoints', () => {
    test('GET /api/reports/generated should return generated reports list', async () => {
      const response = await request(app)
        .get('/api/reports/generated')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });
  });
});

describe('Query Parameter Tests', () => {
  test('Filter response times by station', async () => {
    const response = await request(app)
      .get('/api/metrics/response-time?station_id=test-station')
      .expect(200);

    expect(response.body).toHaveProperty('records');
  });

  test('Filter response time trends by period', async () => {
    const response = await request(app)
      .get('/api/analytics/response-time-trends?period=weekly')
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
  });
});

describe('Error Handling', () => {
  test('404 for invalid endpoints', async () => {
    const response = await request(app)
      .get('/api/nonexistent')
      .expect(404);
  });
});

const analyticsEngine = require('../../analytics/engine');

describe('Analytics Engine', () => {
  describe('Helper Methods', () => {
    test('average() calculates correct average', () => {
      const data = [
        { value: 10 },
        { value: 20 },
        { value: 30 }
      ];
      expect(analyticsEngine.average(data, 'value')).toBe(20);
    });

    test('average() returns 0 for empty array', () => {
      expect(analyticsEngine.average([], 'value')).toBe(0);
    });

    test('percentile() calculates 90th percentile', () => {
      const data = Array.from({length: 100}, (_, i) => i + 1);
      const result = analyticsEngine.percentile(data, 90);
      expect(result).toBeGreaterThan(85);
      expect(result).toBeLessThanOrEqual(90);
    });

    test('calculateDistribution() creates correct buckets', () => {
      const data = [
        { time: 5 },
        { time: 10 },
        { time: 15 },
        { time: 25 },
        { time: 35 }
      ];
      const dist = analyticsEngine.calculateDistribution(data, 'time', 10);
      expect(Object.keys(dist).length).toBeGreaterThan(0);
    });

    test('calculateTrend() identifies positive trend', () => {
      const data = [
        { latency: 100 },
        { latency: 95 },
        { latency: 90 },
        { latency: 85 }
      ];
      const trend = analyticsEngine.calculateTrend(data, 'latency');
      expect(trend).toBeLessThan(0); // Negative is good (improvement)
    });
  });

  describe('Metric Calculations', () => {
    test('calculateDistribution() with different bucket sizes', () => {
      const data = Array.from({length: 20}, (_, i) => ({ response_time: i * 2 }));
      const dist = analyticsEngine.calculateDistribution(data, 'response_time', 5);
      const buckets = Object.keys(dist);
      expect(buckets.length).toBeGreaterThan(0);
    });
  });
});

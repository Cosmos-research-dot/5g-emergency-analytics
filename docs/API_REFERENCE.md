# 5G Emergency Response Analytics - API Reference

## Base URL
```
http://localhost:3000/api
```

## Authentication
Currently no authentication required. Add JWT in future implementations.

---

## Health & Status

### Health Check
```
GET /health
```

Returns system health status.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-02-07T10:30:00Z",
  "database": { "status": "connected" },
  "redis": { "status": "connected" },
  "uptime": 3600
}
```

### Data Quality Check
```
GET /health/data-quality
```

Returns data completeness and quality metrics.

**Response:**
```json
{
  "timestamp": "2024-02-07T10:30:00Z",
  "checks": [
    {
      "metric": "Response Times",
      "completeness_percent": "98.5",
      "total_records": 1200
    }
  ],
  "overall_quality_score": 97.2,
  "data_quality_status": "excellent"
}
```

---

## Metrics

### Response Time Metrics
```
GET /metrics/response-time?station_id=STATION_ID&start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
```

**Query Parameters:**
- `station_id` (optional): Filter by ambulance station
- `start_date` (optional): Start date in YYYY-MM-DD format
- `end_date` (optional): End date in YYYY-MM-DD format

**Response:**
```json
{
  "records": [
    {
      "dispatch_to_onscene_min": 8.5,
      "onscene_to_transport_min": 12.3,
      "transport_to_hospital_min": 15.2,
      "total_response_min": 36.0,
      "ambulance": "AMB-001",
      "station": "Central Station"
    }
  ],
  "aggregates": {
    "avg_dispatch_to_onscene": 8.2,
    "avg_onscene_to_transport": 12.1,
    "avg_transport_to_hospital": 15.8,
    "avg_total_response": 36.1,
    "percentile_90_total_response": 45.3
  },
  "distribution": {
    "0-5": 45,
    "5-10": 120,
    "10-15": 200
  }
}
```

### Patient Outcome Metrics
```
GET /metrics/patient-outcomes?hospital_id=HOSPITAL_ID&condition=CONDITION
```

**Query Parameters:**
- `hospital_id` (optional): Filter by hospital
- `condition` (optional): Primary condition (cardiac, trauma, stroke, etc.)
- `start_date` (optional): Start date

**Response:**
```json
{
  "records": [
    {
      "patient_id": "uuid",
      "age": 45,
      "gender": "M",
      "primary_condition": "cardiac",
      "survival": true,
      "icu_admission": false,
      "los_days": 3
    }
  ],
  "aggregates": {
    "total_patients": 150,
    "survival_rate": 0.96,
    "icu_admission_rate": 0.23,
    "readmission_rate_30_day": 0.08,
    "avg_los_days": 3.2,
    "avg_satisfaction": 8.5
  }
}
```

### Network Performance Metrics
```
GET /metrics/network-performance?network_type=5G&ambulance_id=AMBULANCE_ID
```

**Query Parameters:**
- `network_type` (optional): 4G, 5G, or URLLC
- `ambulance_id` (optional): Filter by ambulance
- `start_time` (optional): Start timestamp

**Response:**
```json
{
  "records": [
    {
      "response_id": "uuid",
      "network_type": "5G",
      "latency_ms": 12.5,
      "packet_loss_percent": 0.2,
      "throughput_mbps": 450,
      "video_lag_ms": 35
    }
  ],
  "networkComparison": {
    "5G": {
      "avg_latency_ms": 12.5,
      "avg_packet_loss": 0.2,
      "avg_throughput_mbps": 450,
      "connection_reliability_percent": 99.8
    },
    "4G": {
      "avg_latency_ms": 45.3,
      "avg_packet_loss": 1.2,
      "avg_throughput_mbps": 25,
      "connection_reliability_percent": 99.2
    }
  }
}
```

### Fleet Utilization
```
GET /metrics/fleet-utilization
```

**Response:**
```json
[
  {
    "ambulance_id": "uuid",
    "call_sign": "AMB-001",
    "total_shifts": 30,
    "total_hours": 240.5,
    "total_calls": 85,
    "total_miles": 1250.3
  }
]
```

### Hospital Capacity
```
GET /metrics/hospital-capacity
```

**Response:**
```json
[
  {
    "hospital_id": "uuid",
    "name": "Central Hospital",
    "timestamp": "2024-02-07T10:30:00Z",
    "bed_utilization_percent": 82.5,
    "ed_wait_time_minutes": 45,
    "icu_utilization_percent": 75.2,
    "overflow_state": false
  }
]
```

---

## Dashboards

### Executive Dashboard
```
GET /dashboards/executive
```

**Response:**
```json
{
  "timestamp": "2024-02-07T10:30:00Z",
  "responseTime": {
    "avg_response_time": 36.2,
    "p90_response_time": 45.8,
    "total_calls": 850
  },
  "patientOutcomes": {
    "total_patients": 780,
    "survival_rate": 96.5,
    "icu_rate": 23.2
  },
  "networkPerformance": [
    {
      "network_type": "5G",
      "avg_latency": 12.5,
      "samples": 450
    }
  ],
  "kpis": {
    "lives_saved_today": 780,
    "network_reliability": "99.98%",
    "response_time_improvement_5g": "+23%"
  }
}
```

### Operational Dashboard
```
GET /dashboards/operational
```

Returns real-time ambulance locations, hospital status, and active calls.

### Clinical Dashboard
```
GET /dashboards/clinical
```

Returns patient outcomes, condition-specific data, and procedure success rates.

### Network Dashboard
```
GET /dashboards/network
```

Returns 5G network performance, latency trends, and reliability metrics.

### Financial Dashboard
```
GET /dashboards/financial
```

Returns cost analysis, hospital revenue, and estimated savings.

---

## Analytics

### Response Time Trends
```
GET /analytics/response-time-trends?period=daily|hourly|weekly|monthly
```

**Response:**
```json
[
  {
    "period": "2024-02-07",
    "avg_dispatch": 8.2,
    "avg_onscene": 12.1,
    "avg_transport": 15.8,
    "avg_total": 36.1,
    "call_count": 45
  }
]
```

### Station Comparison
```
GET /analytics/station-comparison
```

Compares performance across all ambulance stations.

### Hospital Comparison
```
GET /analytics/hospital-comparison
```

Compares outcomes and metrics across hospitals.

### 5G Impact Analysis
```
GET /analytics/5g-impact-analysis
```

**Response:**
```json
{
  "networks": [
    {
      "network_type": "5G",
      "total_calls": 400,
      "avg_dispatch": 7.8,
      "avg_total_response": 32.5,
      "survival_rate": 97.2
    },
    {
      "network_type": "4G",
      "total_calls": 450,
      "avg_dispatch": 9.5,
      "avg_total_response": 39.2,
      "survival_rate": 94.8
    }
  ],
  "improvements": {
    "5G": {
      "response_time_improvement_percent": 17.0,
      "survival_rate_improvement_percent": 2.4
    }
  }
}
```

### Geographic Heatmap
```
GET /analytics/heatmap/response-times
```

Returns response time data by geographic location for heatmap visualization.

### Demand Forecast
```
GET /analytics/forecast/demand
```

Predicts call volume by date and hour.

### Capacity Forecast
```
GET /analytics/forecast/capacity?hospital_id=HOSPITAL_ID
```

Predicts hospital bed occupancy.

---

## Reports

### Generate Daily Report
```
POST /reports/generate/daily
```

**Request Body:**
```json
{
  "date": "2024-02-07",
  "formats": ["excel", "pdf"],
  "email_recipients": ["admin@hospital.local"]
}
```

**Response:**
```json
{
  "success": true,
  "message": "Daily report generated successfully",
  "filename": "daily-report-2024-02-07"
}
```

### Generate Weekly Report
```
POST /reports/generate/weekly
```

**Request Body:**
```json
{
  "date": "2024-02-07",
  "formats": ["excel", "pdf"],
  "email_recipients": []
}
```

### Generate Monthly Report
```
POST /reports/generate/monthly
```

Similar to weekly report.

### List Generated Reports
```
GET /reports/generated?limit=50&offset=0
```

**Response:**
```json
[
  {
    "id": "uuid",
    "report_type": "daily",
    "report_name": "Daily Report 2024-02-07",
    "report_period_start": "2024-02-07",
    "report_period_end": "2024-02-07",
    "file_format": "excel",
    "file_size_bytes": 125456,
    "created_at": "2024-02-07T10:30:00Z",
    "download_count": 5
  }
]
```

### Get Report Details
```
GET /reports/:id
```

### Download Report
```
GET /reports/:id/download
```

---

## Error Handling

All errors are returned with appropriate HTTP status codes and JSON response:

```json
{
  "error": {
    "message": "Error description",
    "status": 400
  }
}
```

### Common HTTP Status Codes:
- `200` - Success
- `400` - Bad Request (invalid parameters)
- `404` - Not Found
- `500` - Server Error
- `503` - Service Unavailable

---

## Rate Limiting

Default rate limit: 100 requests per 15 minutes per IP address.

---

## Caching

Most endpoints cache results for performance:
- Executive Dashboard: 5 minutes
- Operational Dashboard: 5 minutes (lower for real-time)
- Analytics: 10-30 minutes
- Reports: 1 hour

Cache is invalidated on data updates.

---

## WebSocket Real-Time Updates

Connect to WebSocket for real-time metrics:

```javascript
const socket = io('http://localhost:3000');

socket.emit('subscribe:metrics', { metricType: 'response_time' });

socket.on('metrics:update', (data) => {
  console.log('New metric:', data);
});
```

---

## Example Queries

### Get 90th percentile response time for specific station
```bash
curl "http://localhost:3000/api/metrics/response-time?station_id=central-station&start_date=2024-02-01&end_date=2024-02-07"
```

### Compare 5G vs 4G impact
```bash
curl "http://localhost:3000/api/analytics/5g-impact-analysis"
```

### Generate PDF report and email
```bash
curl -X POST "http://localhost:3000/api/reports/generate/daily" \
  -H "Content-Type: application/json" \
  -d '{
    "date": "2024-02-07",
    "formats": ["pdf"],
    "email_recipients": ["admin@hospital.local"]
  }'
```

---

## Support

For issues or feature requests, contact: analytics@5g-emergency.local

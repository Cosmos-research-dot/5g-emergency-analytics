# 5G Emergency Response Network - Analytics & Reporting System

## Overview

A comprehensive analytics and reporting platform for 5G-enabled emergency medical services. Tracks response times, patient outcomes, network performance, ambulance fleet utilization, hospital capacity, and 5G network impact metrics.

**Key Metrics Tracked:**
- Response time analytics (dispatch to on-scene, on-scene to transport, transport to hospital)
- Patient outcomes (survival rate, ICU admission, length of stay, readmission)
- Network performance (5G vs 4G latency, throughput, reliability)
- Fleet utilization (ambulance usage, paramedic workload)
- Hospital capacity (bed utilization, ED wait times, overflow incidents)
- 5G impact metrics (lives saved, response time improvement, cost savings)

## Technology Stack

- **Backend**: Node.js + Express.js
- **Database**: PostgreSQL with materialized views for analytics
- **Cache**: Redis for real-time metrics caching
- **Real-time**: Socket.io for WebSocket updates
- **Reporting**: ExcelJS + Puppeteer for PDF/Excel generation
- **Visualization**: Recharts + D3.js
- **Scheduled Jobs**: Bull job queue
- **Machine Learning**: TensorFlow.js for predictions
- **Testing**: Jest + Supertest

## Quick Start

### Prerequisites
- Node.js 16+
- PostgreSQL 12+
- Redis 6+

### Installation

```bash
# Clone repository
git clone <repo-url>
cd 5g-analytics

# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your database and Redis credentials

# Run database migrations
npm run migrate

# Seed sample data (optional)
npm run seed

# Start development server
npm run dev
```

Server will start on `http://localhost:3000`

## Project Structure

```
5g-analytics/
├── src/
│   ├── database/
│   │   ├── pool.js          # Database connection pool
│   │   └── schema.sql       # Database schema & views
│   ├── analytics/
│   │   └── engine.js        # Analytics calculation engine
│   ├── cache/
│   │   └── redis.js         # Redis client & caching
│   ├── reporting/
│   │   └── generator.js     # Report generation (PDF, Excel, CSV)
│   ├── routes/
│   │   ├── metrics.js       # Metrics endpoints
│   │   ├── dashboards.js    # Dashboard endpoints
│   │   ├── reports.js       # Report endpoints
│   │   ├── analytics.js     # Analytics endpoints
│   │   └── health.js        # Health check
│   ├── services/
│   │   └── predictive.js    # ML predictions (demand, severity, capacity)
│   ├── utils/
│   │   └── logger.js        # Logging utility
│   └── tests/
│       ├── unit/            # Unit tests
│       └── integration/      # Integration tests
├── public/                   # Dashboard frontend (static)
├── reports/                  # Generated reports
├── docs/
│   ├── API_REFERENCE.md     # API documentation
│   ├── METRICS_DEFINITIONS.md
│   └── DASHBOARD_GUIDE.md
├── migrations/              # Database migrations
├── server.js                # Main application entry point
├── package.json
└── README.md
```

## Database Schema

### Core Tables

**ambulances** - Fleet vehicles
**ambulance_stations** - Station locations
**hospitals** - Hospital information & capabilities
**paramedics** - Paramedic staff records
**emergency_calls** - Emergency call records
**responses** - Emergency response records
**patients** - Patient information
**patient_outcomes** - Patient discharge & outcome data

### Analytics Tables

**network_metrics** - 5G/4G network performance data
**hospital_capacity** - Hospital bed utilization tracking
**response_time_analytics** - Calculated response times
**daily_analytics** - Pre-calculated daily metrics

### Materialized Views

- `mv_response_times` - Response time calculations
- `mv_patient_outcomes_summary` - Patient outcome aggregations
- `mv_network_performance_summary` - Network metrics by type

## API Endpoints

### Metrics
```
GET /api/metrics/response-time           # Response time analytics
GET /api/metrics/patient-outcomes        # Patient outcome metrics
GET /api/metrics/network-performance     # Network metrics (4G/5G/URLLC)
GET /api/metrics/fleet-utilization      # Ambulance fleet stats
GET /api/metrics/hospital-capacity       # Hospital bed utilization
```

### Dashboards
```
GET /api/dashboards/executive            # Executive KPI dashboard
GET /api/dashboards/operational          # Real-time operational status
GET /api/dashboards/clinical             # Patient outcome dashboard
GET /api/dashboards/network              # 5G network performance
GET /api/dashboards/financial            # Cost & revenue analysis
```

### Analytics
```
GET /api/analytics/response-time-trends  # Hourly/daily/weekly/monthly trends
GET /api/analytics/station-comparison    # Compare ambulance stations
GET /api/analytics/hospital-comparison   # Compare hospital performance
GET /api/analytics/5g-impact-analysis    # 5G vs 4G impact metrics
GET /api/analytics/heatmap/response-times # Geographic response time heatmap
GET /api/analytics/forecast/demand       # Predict call volume
GET /api/analytics/forecast/capacity     # Predict hospital occupancy
```

### Reports
```
POST /api/reports/generate/daily         # Generate daily report
POST /api/reports/generate/weekly        # Generate weekly report
POST /api/reports/generate/monthly       # Generate monthly report
GET /api/reports/generated               # List generated reports
GET /api/reports/:id/download            # Download report
```

### Health
```
GET /api/health                          # System health check
GET /api/health/data-quality             # Data quality metrics
```

## Dashboards

### 1. Executive Dashboard
**Audience**: Leadership, administrators
**Content**:
- KPIs: Lives saved, network reliability, response time improvement
- Response time trends (7-day view)
- Survival rate & patient outcomes
- 5G impact metrics
- Cost savings estimate

### 2. Operational Dashboard
**Audience**: Dispatch, logistics
**Content**:
- Real-time ambulance locations & status
- Hospital occupancy & overflow alerts
- Active calls in progress
- Ambulance availability
- Station load balancing

### 3. Clinical Dashboard
**Audience**: Medical directors, QA
**Content**:
- Patient outcomes by condition (cardiac, trauma, stroke)
- Mortality rate trends
- ICU admission rates
- Clinical intervention success rates
- APACHE/SOFA scores

### 4. Network Dashboard
**Audience**: Network engineers, IT
**Content**:
- 5G vs 4G vs URLLC performance comparison
- Latency trends
- Packet loss & reliability
- Network congestion patterns
- Video consultation quality metrics

### 5. Financial Dashboard
**Audience**: Finance, hospital admin
**Content**:
- Cost per call
- Revenue per hospital
- Cost savings from 5G
- Estimated ROI
- Operational efficiency

## Key Features

### Real-Time Metrics
WebSocket-based real-time updates for ambulances, hospitals, and network metrics.

```javascript
const socket = io('http://localhost:3000');
socket.emit('subscribe:metrics', { metricType: 'response_time' });
socket.on('metrics:update', (data) => { /* Update UI */ });
```

### Automated Reports
- Daily reports (2 AM UTC)
- Weekly reports (Monday 2 AM UTC)
- Monthly reports (1st of month 2 AM UTC)
- Email delivery
- PDF, Excel, CSV formats

### Predictive Analytics
- **Demand Forecasting**: Predict call volume by location & time
- **Severity Prediction**: Estimate patient acuity on-scene
- **Capacity Forecasting**: Predict hospital bed occupancy 24-48 hours ahead

### Data Quality
- Completeness checks (target: > 95%)
- Outlier detection
- Data validation rules
- Audit logging

### Caching Strategy
- Executive/Operational dashboards: 5-minute cache
- Analytics: 10-30 minute cache
- Reports: 1-hour cache
- Network metrics: 5-minute cache
- Redis-backed for horizontal scaling

## Testing

```bash
# Run all tests
npm test

# Unit tests only
npm run test:unit

# Integration tests only
npm run test:integration

# With coverage
npm test -- --coverage
```

## Performance Optimization

- Materialized views refresh every 15 minutes
- Redis caching for dashboard endpoints
- Database indexes on frequently queried fields
- Connection pooling (max 20 connections)
- Query optimization with EXPLAIN ANALYZE
- Slow query logging (> 1 second)

## Deployment

### Docker
```bash
docker build -t 5g-analytics .
docker run -p
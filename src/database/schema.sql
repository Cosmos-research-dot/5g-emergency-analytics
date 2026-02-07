-- 5G Emergency Response Network Analytics Schema

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ===== CORE ENTITIES =====

CREATE TABLE IF NOT EXISTS ambulances (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  call_sign VARCHAR(50) UNIQUE NOT NULL,
  station_id UUID NOT NULL,
  vehicle_type VARCHAR(50),
  registration_plate VARCHAR(20),
  active BOOLEAN DEFAULT true,
  commissioned_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ambulance_stations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  location_name VARCHAR(255),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  address TEXT,
  phone VARCHAR(20),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hospitals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  location_name VARCHAR(255),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  address TEXT,
  phone VARCHAR(20),
  total_beds INTEGER,
  icu_beds INTEGER,
  trauma_beds INTEGER,
  cardiac_beds INTEGER,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS paramedics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  station_id UUID NOT NULL REFERENCES ambulance_stations(id),
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  employee_id VARCHAR(50) UNIQUE,
  role VARCHAR(50),
  certification_level VARCHAR(50),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===== EMERGENCY CALLS & RESPONSES =====

CREATE TABLE IF NOT EXISTS emergency_calls (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  call_number VARCHAR(50) UNIQUE NOT NULL,
  reported_at TIMESTAMP NOT NULL,
  call_type VARCHAR(100),
  priority SMALLINT (0-5),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  location_description TEXT,
  dispatcher_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT valid_priority CHECK (priority >= 0 AND priority <= 5)
);

CREATE TABLE IF NOT EXISTS responses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  call_id UUID NOT NULL REFERENCES emergency_calls(id),
  ambulance_id UUID NOT NULL REFERENCES ambulances(id),
  station_id UUID NOT NULL REFERENCES ambulance_stations(id),
  response_start_time TIMESTAMP NOT NULL,
  on_scene_arrival_time TIMESTAMP,
  patient_pickup_time TIMESTAMP,
  hospital_arrival_time TIMESTAMP,
  response_end_time TIMESTAMP,
  
  -- Network info
  network_type VARCHAR(20),  -- 4G, 5G, URLLC
  initial_signal_strength DECIMAL(5, 2),
  network_switches INTEGER DEFAULT 0,
  
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS response_paramedics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  response_id UUID NOT NULL REFERENCES responses(id),
  paramedic_id UUID NOT NULL REFERENCES paramedics(id),
  role_on_call VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS response_destinations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  response_id UUID NOT NULL REFERENCES responses(id),
  hospital_id UUID NOT NULL REFERENCES hospitals(id),
  arrival_time TIMESTAMP,
  transfer_reason TEXT,
  bed_type_requested VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===== PATIENT DATA =====

CREATE TABLE IF NOT EXISTS patients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  medical_record_number VARCHAR(50) UNIQUE,
  call_id UUID NOT NULL REFERENCES emergency_calls(id),
  age SMALLINT,
  gender VARCHAR(20),
  primary_condition VARCHAR(255),
  secondary_conditions TEXT,
  allergies TEXT,
  medications TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS patient_outcomes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  hospital_id UUID REFERENCES hospitals(id),
  admission_time TIMESTAMP,
  discharge_time TIMESTAMP,
  icu_admission BOOLEAN DEFAULT false,
  icu_admission_time TIMESTAMP,
  icu_discharge_time TIMESTAMP,
  in_hospital_mortality BOOLEAN DEFAULT false,
  mortality_time TIMESTAMP,
  readmission_30_days BOOLEAN DEFAULT false,
  readmission_date TIMESTAMP,
  satisfaction_score SMALLINT,
  apache_score SMALLINT,
  sofa_score SMALLINT,
  outcome_condition_specific JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===== CLINICAL INTERVENTIONS =====

CREATE TABLE IF NOT EXISTS clinical_interventions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID NOT NULL REFERENCES patients(id),
  response_id UUID REFERENCES responses(id),
  intervention_type VARCHAR(100),
  performed_by VARCHAR(100),
  performed_at TIMESTAMP,
  success BOOLEAN,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS equipment_usage (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  response_id UUID NOT NULL REFERENCES responses(id),
  equipment_type VARCHAR(100),
  usage_duration_minutes INTEGER,
  used BOOLEAN DEFAULT true,
  outcome VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===== NETWORK PERFORMANCE =====

CREATE TABLE IF NOT EXISTS network_metrics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  response_id UUID REFERENCES responses(id),
  ambulance_id UUID REFERENCES ambulances(id),
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  network_type VARCHAR(20),
  latency_ms DECIMAL(8, 2),
  jitter_ms DECIMAL(8, 2),
  packet_loss_percent DECIMAL(5, 2),
  throughput_mbps DECIMAL(8, 2),
  signal_strength_dbm SMALLINT,
  signal_quality_rsrp SMALLINT,
  network_slice VARCHAR(50),
  video_bitrate_kbps INTEGER,
  video_lag_ms INTEGER,
  connection_stability_percent DECIMAL(5, 2),
  handover_events INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_timestamp (timestamp),
  INDEX idx_response (response_id),
  INDEX idx_ambulance (ambulance_id)
);

CREATE TABLE IF NOT EXISTS network_congestion (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  location_area_code VARCHAR(50),
  network_type VARCHAR(20),
  connected_devices INTEGER,
  network_load_percent DECIMAL(5, 2),
  available_bandwidth_mbps INTEGER,
  active_slices INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_timestamp (timestamp)
);

-- ===== HOSPITAL CAPACITY =====

CREATE TABLE IF NOT EXISTS hospital_capacity (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  hospital_id UUID NOT NULL REFERENCES hospitals(id),
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  total_occupied_beds INTEGER,
  bed_utilization_percent DECIMAL(5, 2),
  ed_wait_time_minutes INTEGER,
  ed_occupancy SMALLINT,
  icu_occupied SMALLINT,
  icu_utilization_percent DECIMAL(5, 2),
  trauma_occupied SMALLINT,
  cardiac_occupied SMALLINT,
  overflow_state BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_hospital_timestamp (hospital_id, timestamp)
);

-- ===== AMBULANCE OPERATIONS =====

CREATE TABLE IF NOT EXISTS ambulance_shifts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ambulance_id UUID NOT NULL REFERENCES ambulances(id),
  shift_start TIMESTAMP NOT NULL,
  shift_end TIMESTAMP,
  paramedic_ids UUID[],
  shift_status VARCHAR(50),
  total_calls INTEGER DEFAULT 0,
  total_miles DECIMAL(8, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ambulance_maintenance (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ambulance_id UUID NOT NULL REFERENCES ambulances(id),
  maintenance_type VARCHAR(100),
  scheduled_date DATE,
  completion_date DATE,
  duration_hours DECIMAL(5, 2),
  cost_dollars DECIMAL(8, 2),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===== PERFORMANCE ANALYTICS =====

CREATE TABLE IF NOT EXISTS response_time_analytics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  response_id UUID NOT NULL REFERENCES responses(id),
  dispatch_to_onscene_minutes DECIMAL(6, 2),
  onscene_to_transport_minutes DECIMAL(6, 2),
  transport_to_hospital_minutes DECIMAL(6, 2),
  total_response_time_minutes DECIMAL(6, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_response (response_id)
);

CREATE TABLE IF NOT EXISTS daily_analytics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_date DATE NOT NULL,
  metric_type VARCHAR(100),
  dimension_1 VARCHAR(255),
  dimension_2 VARCHAR(255),
  value DECIMAL(12, 4),
  value_type VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(report_date, metric_type, dimension_1, dimension_2),
  INDEX idx_date_metric (report_date, metric_type)
);

-- ===== PREDICTIONS =====

CREATE TABLE IF NOT EXISTS demand_forecasts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  forecast_date DATE NOT NULL,
  hour_of_day SMALLINT,
  location_area_code VARCHAR(50),
  predicted_calls INTEGER,
  confidence_percent DECIMAL(5, 2),
  model_version VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_forecast_date (forecast_date)
);

CREATE TABLE IF NOT EXISTS severity_predictions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  call_id UUID NOT NULL REFERENCES emergency_calls(id),
  predicted_severity SMALLINT,
  confidence_percent DECIMAL(5, 2),
  prediction_rationale TEXT,
  model_version VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS capacity_forecasts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  hospital_id UUID NOT NULL REFERENCES hospitals(id),
  forecast_timestamp TIMESTAMP NOT NULL,
  predicted_occupancy_percent DECIMAL(5, 2),
  confidence_percent DECIMAL(5, 2),
  model_version VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_hospital_forecast (hospital_id, forecast_timestamp)
);

-- ===== REPORTS & EXPORTS =====

CREATE TABLE IF NOT EXISTS generated_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_type VARCHAR(100),
  report_name VARCHAR(255),
  report_period_start DATE,
  report_period_end DATE,
  generated_by VARCHAR(100),
  file_path VARCHAR(500),
  file_format VARCHAR(20),
  file_size_bytes INTEGER,
  scheduled_job_id UUID,
  email_recipients TEXT[],
  sent_at TIMESTAMP,
  download_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_report_type_date (report_type, created_at)
);

CREATE TABLE IF NOT EXISTS report_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255),
  report_type VARCHAR(100),
  frequency VARCHAR(50),
  cron_expression VARCHAR(100),
  recipients TEXT[],
  enabled BOOLEAN DEFAULT true,
  last_run TIMESTAMP,
  next_run TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===== DATA QUALITY =====

CREATE TABLE IF NOT EXISTS data_quality_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  check_type VARCHAR(100),
  table_name VARCHAR(100),
  total_records INTEGER,
  issues_found INTEGER,
  completeness_percent DECIMAL(5, 2),
  outliers_detected INTEGER,
  issue_details JSONB,
  check_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_check_timestamp (check_timestamp)
);

-- ===== AUDIT LOG =====

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  action_type VARCHAR(100),
  entity_type VARCHAR(100),
  entity_id UUID,
  user_id VARCHAR(100),
  changes JSONB,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_timestamp (timestamp),
  INDEX idx_entity (entity_type, entity_id)
);

-- ===== INDEXES FOR PERFORMANCE =====

CREATE INDEX IF NOT EXISTS idx_responses_call_id ON responses(call_id);
CREATE INDEX IF NOT EXISTS idx_responses_ambulance_id ON responses(ambulance_id);
CREATE INDEX IF NOT EXISTS idx_responses_station_id ON responses(station_id);
CREATE INDEX IF NOT EXISTS idx_responses_time ON responses(response_start_time);
CREATE INDEX IF NOT EXISTS idx_responses_network ON responses(network_type);

CREATE INDEX IF NOT EXISTS idx_patient_outcomes_patient ON patient_outcomes(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_outcomes_hospital ON patient_outcomes(hospital_id);
CREATE INDEX IF NOT EXISTS idx_patient_outcomes_date ON patient_outcomes(admission_time);

CREATE INDEX IF NOT EXISTS idx_network_metrics_time ON network_metrics(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_network_metrics_response ON network_metrics(response_id);
CREATE INDEX IF NOT EXISTS idx_network_metrics_ambulance ON network_metrics(ambulance_id);

CREATE INDEX IF NOT EXISTS idx_ambulances_station ON ambulances(station_id);
CREATE INDEX IF NOT EXISTS idx_paramedics_station ON paramedics(station_id);
CREATE INDEX IF NOT EXISTS idx_response_paramedics_response ON response_paramedics(response_id);

-- ===== MATERIALIZED VIEWS FOR ANALYTICS =====

CREATE MATERIALIZED VIEW IF NOT EXISTS mv_response_times AS
SELECT 
  r.id as response_id,
  r.call_id,
  a.id as ambulance_id,
  s.id as station_id,
  r.response_start_time,
  r.on_scene_arrival_time,
  r.patient_pickup_time,
  r.hospital_arrival_time,
  EXTRACT(EPOCH FROM (r.on_scene_arrival_time - r.response_start_time))/60 as dispatch_to_onscene_min,
  EXTRACT(EPOCH FROM (r.patient_pickup_time - r.on_scene_arrival_time))/60 as onscene_to_transport_min,
  EXTRACT(EPOCH FROM (r.hospital_arrival_time - r.patient_pickup_time))/60 as transport_to_hospital_min,
  EXTRACT(EPOCH FROM (r.hospital_arrival_time - r.response_start_time))/60 as total_response_min,
  r.network_type,
  DATE(r.response_start_time) as response_date,
  EXTRACT(HOUR FROM r.response_start_time) as response_hour
FROM responses r
JOIN ambulances a ON r.ambulance_id = a.id
JOIN ambulance_stations s ON r.station_id = s.id
WHERE r.on_scene_arrival_time IS NOT NULL
  AND r.hospital_arrival_time IS NOT NULL;

CREATE MATERIALIZED VIEW IF NOT EXISTS mv_patient_outcomes_summary AS
SELECT 
  p.id as patient_id,
  po.id as outcome_id,
  po.hospital_id,
  p.age,
  p.gender,
  p.primary_condition,
  po.admission_time,
  po.discharge_time,
  po.icu_admission,
  po.in_hospital_mortality,
  po.readmission_30_days,
  po.satisfaction_score,
  po.apache_score,
  po.sofa_score,
  EXTRACT(DAY FROM (po.discharge_time - po.admission_time)) as los_days,
  DATE(po.admission_time) as admission_date
FROM patients p
JOIN patient_outcomes po ON p.id = po.patient_id;

CREATE MATERIALIZED VIEW IF NOT EXISTS mv_network_performance_summary AS
SELECT 
  nm.response_id,
  nm.ambulance_id,
  nm.network_type,
  AVG(nm.latency_ms) as avg_latency_ms,
  MAX(nm.latency_ms) as max_latency_ms,
  AVG(nm.packet_loss_percent) as avg_packet_loss,
  AVG(nm.throughput_mbps) as avg_throughput,
  AVG(nm.video_lag_ms) as avg_video_lag,
  DATE(nm.timestamp) as metric_date
FROM network_metrics nm
GROUP BY nm.response_id, nm.ambulance_id, nm.network_type, DATE(nm.timestamp);

-- Refresh permissions
ALTER MATERIALIZED VIEW mv_response_times OWNER TO postgres;
ALTER MATERIALIZED VIEW mv_patient_outcomes_summary OWNER TO postgres;
ALTER MATERIALIZED VIEW mv_network_performance_summary OWNER TO postgres;
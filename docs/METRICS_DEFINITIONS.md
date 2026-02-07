# Metrics Definitions Guide

## Response Time Metrics

### Dispatch to On-Scene (Minutes)
Time from emergency call reported to ambulance arrival at scene.
- **Good Target**: < 8 minutes
- **Benchmark**: 10 minutes
- **Critical**: > 15 minutes

### On-Scene to Transport (Minutes)
Time from ambulance arrival at scene to patient transport beginning.
- **Good Target**: < 15 minutes
- **Benchmark**: 20 minutes
- **Critical**: > 30 minutes

### Transport to Hospital (Minutes)
Time from ambulance departure with patient to hospital arrival.
- **Good Target**: < 20 minutes
- **Benchmark**: 25 minutes
- **Varies**: Based on distance to nearest hospital

### Total Response Time (Minutes)
Complete time from call to hospital arrival (door-to-door).
- **Good Target**: < 45 minutes
- **Benchmark**: 60 minutes
- **Critical**: > 90 minutes

### Time-to-Treatment Reduction
Percentage improvement in time from patient contact to definitive treatment.
- **Baseline (4G)**: Average time to treatment
- **5G Improvement**: Expected 15-25% reduction
- **Impact**: Earlier intervention = better outcomes

---

## Patient Outcome Metrics

### Survival Rate
Percentage of patients discharged alive vs. in-hospital mortality.
- **Formula**: (Total Admissions - Deaths) / Total Admissions × 100
- **Good Target**: > 95%
- **Benchmark**: 90-95%
- **Tracks**: Primary measure of clinical effectiveness

### ICU Admission Rate
Percentage of patients requiring intensive care.
- **Formula**: ICU Admissions / Total Admissions × 100
- **Normal Range**: 15-25%
- **High**: 25-35%
- **Very High**: > 35% (suggests severe cases or understaffing)

### Hospital Length of Stay (Days)
Average number of days patient remains hospitalized.
- **Cardiac**: 3-5 days
- **Trauma**: 4-7 days
- **Stroke**: 5-10 days
- **Shorter**: Better efficiency, lower costs

### In-Hospital Mortality Rate
Percentage of deaths occurring during hospitalization.
- **Formula**: Deaths / Total Admissions × 100
- **Good Target**: < 3%
- **Benchmark**: 3-5%
- **Critical**: > 7%

### 30-Day Readmission Rate
Percentage of patients returning to hospital within 30 days.
- **Formula**: Readmissions within 30 days / Discharges × 100
- **Good Target**: < 10%
- **Benchmark**: 10-15%
- **Indicates**: Quality of discharge planning and follow-up

### Patient Satisfaction Score
Patient-reported satisfaction (0-10 scale).
- **Excellent**: 8-10
- **Good**: 7-8
- **Average**: 6-7
- **Poor**: < 6

### APACHE Score
Acute Physiology and Chronic Health Evaluation score (0-71).
- **Higher = Sicker Patient**
- **0-15**: Low severity
- **15-25**: Moderate severity
- **> 25**: High severity
- **Used for**: Risk adjustment in comparisons

### SOFA Score
Sequential Organ Failure Assessment (0-24).
- **Higher = More Organ Dysfunction**
- **0-6**: Mild
- **7-11**: Moderate
- **> 12**: Severe
- **Predicts**: Mortality risk

---

## Network Performance Metrics

### Latency (Milliseconds)
Time for data to travel from source to destination.
- **4G**: 45-100 ms average
- **5G**: 10-30 ms average
- **URLLC**: < 10 ms (ultra-reliable low-latency)
- **Impact**: Video consultation quality, remote guidance responsiveness

### Jitter (Milliseconds)
Variation in latency (inconsistency).
- **Good**: < 10 ms
- **Acceptable**: 10-50 ms
- **Poor**: > 50 ms
- **Impact**: Video call stability

### Packet Loss Percentage
Percentage of data packets lost in transmission.
- **Good**: < 0.1%
- **Acceptable**: 0.1-1%
- **Poor**: > 1%
- **Impact**: Data reliability, retransmission delays

### Throughput (Mbps)
Data transmission rate (megabits per second).
- **4G**: 10-50 Mbps typical
- **5G**: 100-1000 Mbps typical
- **High Quality Video**: 5-10 Mbps
- **Multiple Video + Data**: 20-50 Mbps required

### Signal Strength (dBm)
Power level of received signal.
- **Excellent**: > -70 dBm
- **Good**: -70 to -85 dBm
- **Fair**: -85 to -100 dBm
- **Poor**: < -100 dBm

### Video Bitrate (kbps)
Data rate for video transmission.
- **HD Quality**: 2500-5000 kbps
- **4K Quality**: 15000-25000 kbps
- **Mobile**: 1000-2500 kbps

### Video Lag (Milliseconds)
Delay in video transmission end-to-end.
- **Acceptable**: < 150 ms
- **Challenging**: 150-300 ms
- **Critical**: > 300 ms (unsuitable for real-time guidance)

### Connection Reliability (Percent)
Uptime percentage for network connection.
- **Target**: 99.999% (5 nines) = 26 seconds downtime/year
- **Excellent**: 99.99% (52 minutes/year)
- **Good**: 99.9% (8.7 hours/year)

---

## Fleet Utilization Metrics

### Ambulance Utilization Rate
Percentage of time ambulance is in active service.
- **Formula**: Hours in service / Available hours × 100
- **Good Target**: 70-85%
- **Benchmark**: 60-80%
- **High**: 85-95% (near capacity)
- **Over-utilized**: > 95%

### Calls per Ambulance
Average number of emergency calls handled per ambulance.
- **Good Target**: 3-5 calls per shift (8 hours)
- **Benchmark**: 2-4 calls per shift
- **High**: > 6 calls per shift (burnout risk)

### Response Time by Ambulance
Individual ambulance performance tracking.
- **Identify**: High vs. low performers
- **Improve**: Under-performing units
- **Reward**: Excellent performance

### Paramedic Workload Distribution
Hours and calls per paramedic.
- **Fair Distribution**: ± 10% variance
- **Over-worked**: > 15% above average
- **Under-utilized**: > 15% below average
- **Importance**: Prevents burnout, ensures quality

### Equipment Usage Tracking
Frequency of clinical equipment deployment.
- **Defibrillator (AED)**: Expected frequency
- **Ventilator**: Expected frequency
- **Monitor/Cardiac**: Expected frequency
- **Use Trends**: Identify disease patterns

---

## Hospital Capacity Metrics

### Bed Utilization Rate
Percentage of available beds occupied.
- **Formula**: Occupied beds / Total beds × 100
- **Optimal**: 75-85%
- **Crowded**: 85-95%
- **Overflow**: > 95%

### ED Wait Time (Minutes)
Time from arrival to first clinical assessment.
- **Good Target**: < 30 minutes
- **Benchmark**: 30-60 minutes
- **Critical**: > 120 minutes

### Occupancy by Hour
Tracks when hospital is busiest.
- **Peak Hours**: Identify surge times
- **Staffing**: Align with demand
- **Capacity Planning**: Prepare for peaks

### Overflow Incidents
Number of times hospital reached capacity.
- **Tracks**: "Hospital Full" events
- **Impact**: Patient routing, ambulance wait times
- **Goal**: Minimize through forecasting and load balancing

### ICU Utilization Rate
Percentage of ICU beds occupied.
- **Formula**: Occupied ICU beds / Total ICU beds × 100
- **Optimal**: 75-80%
- **Crowded**: 85-90%
- **Critical**: > 90%

### Specialty Unit Utilization
Occupancy rates by specialty:
- **Cardiac Unit**
- **Trauma Unit**
- **Stroke Unit**
- **Burn Unit**
- **Used for**: Resource allocation

---

## 5G Network Impact Metrics

### 5G vs 4G Response Time Improvement
Percentage reduction in total response time with 5G.
- **Baseline (4G)**: Average response time
- **5G**: Average response time
- **Improvement**: (4G - 5G) / 4G × 100
- **Target**: 15-25% improvement

### 5G vs 4G
### 5G Survival Rate Improvement
Percentage increase in patient survival with 5G-enabled care.
- **Baseline (4G)**: 94% survival rate
- **With 5G**: 96-97% survival rate
- **Additional Lives Saved**: Per 1000 patients

### Lives Saved by 5G (Estimated)
Calculated improvement in patient outcomes.
- **Formula**: (5G Survival Rate - 4G Baseline) × Total Patients
- **Cost Per Life Saved**: Treatment prevention efficiency
- **Population Impact**: Scaling across region

---

## Financial Metrics

### Cost Per Call
Average operational cost per emergency response.
- **Includes**: Fuel, salaries, equipment, vehicle maintenance
- **Good Target**: $500-$800 per call
- **Varies**: Based on distance, complexity

### Cost Savings from Prevention
Estimated savings from early intervention via 5G.
- **Treatment Cost**: $5,000+ per serious case
- **Prevention Cost**: $1,500 per remote consultation
- **Savings Per Patient**: $3,500+
- **Annual Impact**: (Lives Saved) × Cost Per Save

### Revenue Per Hospital
Patient volume × average insurance reimbursement.
- **Tracks**: Hospital financial health
- **Correlates**: Quality metrics + volume

---

## Support

For metric clarifications: analytics@5g-emergency.local

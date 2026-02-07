const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');
const puppeteer = require('puppeteer');
const moment = require('moment');
const Queue = require('bull');
const nodemailer = require('nodemailer');
const pool = require('../database/pool');
const logger = require('../utils/logger');

const reportQueue = new Queue('reports', {
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379
  }
});

class ReportGenerator {
  constructor() {
    this.reportsDir = path.join(__dirname, '../../reports');
    this.ensureReportsDir();
    this.setupEmailTransport();
  }

  ensureReportsDir() {
    if (!fs.existsSync(this.reportsDir)) {
      fs.mkdirSync(this.reportsDir, { recursive: true });
    }
  }

  setupEmailTransport() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  async initializeScheduledJobs() {
    logger.info('Initializing scheduled report jobs');

    reportQueue.process(async (job) => {
      logger.info(`Processing report job: ${job.id}`);
      try {
        switch (job.data.reportType) {
          case 'daily':
            return await this.generateDailyReport(job.data);
          case 'weekly':
            return await this.generateWeeklyReport(job.data);
          case 'monthly':
            return await this.generateMonthlyReport(job.data);
          default:
            throw new Error(`Unknown report type: ${job.data.reportType}`);
        }
      } catch (error) {
        logger.error(`Report generation failed: ${error.message}`);
        throw error;
      }
    });

    reportQueue.on('completed', (job) => {
      logger.info(`Report job completed: ${job.id}`);
    });

    reportQueue.on('failed', (job, err) => {
      logger.error(`Report job failed: ${job.id} - ${err.message}`);
    });
  }

  // ===== DAILY REPORT =====
  async generateDailyReport(options = {}) {
    const date = moment(options.date || new Date()).format('YYYY-MM-DD');
    const filename = `daily-report-${date}`;

    logger.info(`Generating daily report for ${date}`);

    try {
      const reportData = await this.gatheDailyMetrics(date);
      
      if (options.formats.includes('excel')) {
        await this.generateExcelReport(reportData, `${filename}.xlsx`, 'Daily');
      }

      if (options.formats.includes('pdf')) {
        await this.generatePDFReport(reportData, `${filename}.pdf`, 'Daily');
      }

      if (options.formats.includes('csv')) {
        await this.generateCSVReport(reportData, `${filename}.csv`);
      }

      // Save record to database
      const fileSize = fs.statSync(path.join(this.reportsDir, `${filename}.xlsx`)).size;
      await pool.query(`
        INSERT INTO generated_reports 
        (report_type, report_name, report_period_start, report_period_end, file_path, file_format, file_size_bytes)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, ['daily', `Daily Report ${date}`, date, date, `${filename}.xlsx`, 'excel', fileSize]);

      logger.info(`Daily report generated: ${filename}`);
      return { success: true, filename };
    } catch (error) {
      logger.error(`Error generating daily report: ${error.message}`);
      throw error;
    }
  }

  // ===== WEEKLY REPORT =====
  async generateWeeklyReport(options = {}) {
    const endDate = moment(options.date || new Date());
    const startDate = endDate.clone().subtract(7, 'days');
    const filename = `weekly-report-${startDate.format('YYYY-MM-DD')}-to-${endDate.format('YYYY-MM-DD')}`;

    logger.info(`Generating weekly report from ${startDate} to ${endDate}`);

    try {
      const reportData = await this.gatherWeeklyMetrics(startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD'));

      if (options.formats.includes('excel')) {
        await this.generateExcelReport(reportData, `${filename}.xlsx`, 'Weekly');
      }

      if (options.formats.includes('pdf')) {
        await this.generatePDFReport(reportData, `${filename}.pdf`, 'Weekly');
      }

      logger.info(`Weekly report generated: ${filename}`);
      return { success: true, filename };
    } catch (error) {
      logger.error(`Error generating weekly report: ${error.message}`);
      throw error;
    }
  }

  // ===== MONTHLY REPORT =====
  async generateMonthlyReport(options = {}) {
    const endDate = moment(options.date || new Date()).endOf('month');
    const startDate = endDate.clone().startOf('month');
    const filename = `monthly-report-${startDate.format('YYYY-MM')}`;

    logger.info(`Generating monthly report for ${startDate.format('YYYY-MM')}`);

    try {
      const reportData = await this.gatherMonthlyMetrics(startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD'));

      if (options.formats.includes('excel')) {
        await this.generateExcelReport(reportData, `${filename}.xlsx`, 'Monthly');
      }

      if (options.formats.includes('pdf')) {
        await this.generatePDFReport(reportData, `${filename}.pdf`, 'Monthly');
      }

      logger.info(`Monthly report generated: ${filename}`);
      return { success: true, filename };
    } catch (error) {
      logger.error(`Error generating monthly report: ${error.message}`);
      throw error;
    }
  }

  // ===== METRICS GATHERING =====
  async gatheDailyMetrics(date) {
    const [
      responseTimeData,
      patientOutcomeData,
      networkPerformanceData,
      fleetUtilizationData,
      hospitalCapacityData
    ] = await Promise.all([
      this.getResponseTimeData(date, date),
      this.getPatientOutcomeData(date, date),
      this.getNetworkPerformanceData(date, date),
      this.getFleetUtilizationData(),
      this.getHospitalCapacityData(date, date)
    ]);

    return {
      reportPeriod: date,
      responseTime: responseTimeData,
      patientOutcomes: patientOutcomeData,
      networkPerformance: networkPerformanceData,
      fleetUtilization: fleetUtilizationData,
      hospitalCapacity: hospitalCapacityData,
      generatedAt: moment().format('YYYY-MM-DD HH:mm:ss')
    };
  }

  async gatherWeeklyMetrics(startDate, endDate) {
    const [
      responseTimeData,
      patientOutcomeData,
      networkPerformanceData
    ] = await Promise.all([
      this.getResponseTimeData(startDate, endDate),
      this.getPatientOutcomeData(startDate, endDate),
      this.getNetworkPerformanceData(startDate, endDate)
    ]);

    return {
      reportPeriod: `${startDate} to ${endDate}`,
      responseTime: responseTimeData,
      patientOutcomes: patientOutcomeData,
      networkPerformance: networkPerformanceData,
      generatedAt: moment().format('YYYY-MM-DD HH:mm:ss')
    };
  }

  async gatherMonthlyMetrics(startDate, endDate) {
    return this.gatherWeeklyMetrics(startDate, endDate);
  }

  async getResponseTimeData(startDate, endDate) {
    const query = `
      SELECT 
        COALESCE(AVG(dispatch_to_onscene_min), 0) as avg_dispatch,
        COALESCE(AVG(onscene_to_transport_min), 0) as avg_onscene_transport,
        COALESCE(AVG(transport_to_hospital_min), 0) as avg_transport_hospital,
        COALESCE(AVG(total_response_min), 0) as avg_total_response,
        COUNT(*) as total_calls
      FROM mv_response_times
      WHERE response_date >= $1::DATE AND response_date <= $2::DATE
    `;
    const result = await pool.query(query, [startDate, endDate]);
    return result.rows[0] || {};
  }

  async getPatientOutcomeData(startDate, endDate) {
    const query = `
      SELECT 
        COUNT(*) as total_patients,
        COALESCE(SUM(CASE WHEN in_hospital_mortality = true THEN 1 ELSE 0 END), 0) as mortality_count,
        COALESCE(ROUND(SUM(CASE WHEN in_hospital_mortality = true THEN 1 ELSE 0 END)::NUMERIC / COUNT(*) * 100, 2), 0) as mortality_rate,
        COALESCE(SUM(CASE WHEN icu_admission = true THEN 1 ELSE 0 END), 0) as icu_admissions,
        COALESCE(AVG(EXTRACT(DAY FROM (discharge_time - admission_time))), 0) as avg_los_days,
        COALESCE(AVG(satisfaction_score), 0) as avg_satisfaction
      FROM patient_outcomes
      WHERE admission_time >= $1::DATE AND admission_time <= $2::DATE
    `;
    const result = await pool.query(query, [startDate, endDate]);
    return result.rows[0] || {};
  }

  async getNetworkPerformanceData(startDate, endDate) {
    const query = `
      SELECT 
        network_type,
        COALESCE(AVG(avg_latency_ms), 0) as avg_latency,
        COALESCE(MAX(max_latency_ms), 0) as max_latency,
        COALESCE(AVG(avg_packet_loss), 0) as avg_packet_loss,
        COUNT(*) as sample_count
      FROM mv_network_performance_summary
      WHERE metric_date >= $1::DATE AND metric_date <= $2::DATE
      GROUP BY network_type
    `;
    const result = await pool.query(query, [startDate, endDate]);
    return result.rows;
  }

  async getFleetUtilizationData() {
    const query = `
      SELECT 
        a.call_sign,
        COUNT(s.id) as total_shifts,
        COALESCE(SUM(EXTRACT(EPOCH FROM (s.shift_end - s.shift_start))/3600), 0) as total_hours,
        COALESCE(SUM(s.total_calls), 0) as total_calls
      FROM ambulances a
      LEFT JOIN ambulance_shifts s ON a.id = s.ambulance_id 
        AND s.shift_start >= NOW() - INTERVAL '30 days'
      WHERE a.active = true
      GROUP BY a.id, a.call_sign
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  async getHospitalCapacityData(startDate, endDate) {
    const query = `
      SELECT 
        h.name as hospital,
        COALESCE(AVG(hc.bed_utilization_percent), 0) as avg_bed_utilization,
        COALESCE(AVG(hc.ed_wait_time_minutes), 0) as avg_ed_wait_time,
        COALESCE(AVG(hc.icu_utilization_percent), 0) as avg_icu_utilization,
        SUM(CASE WHEN hc.overflow_state = true THEN 1 ELSE 0 END) as overflow_incidents
      FROM hospitals h
      LEFT JOIN hospital_capacity hc ON h.id = hc.hospital_id 
        AND hc.timestamp >= $1::DATE AND hc.timestamp <= $2::DATE
      GROUP BY h.id, h.name
    `;
    const result = await pool.query(query, [startDate, endDate]);
    return result.rows;
  }

  // ===== REPORT GENERATION =====
  async generateExcelReport(data, filename, reportType) {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(reportType);

    // Header
    worksheet.columns = [
      { header: 'Metric', key: 'metric', width: 40 },
      { header: 'Value', key: 'value', width: 20 }
    ];

    // Response Time Section
    worksheet.addRow({});
    worksheet.addRow({ metric: 'RESPONSE TIME METRICS', value: '' });
    worksheet.addRow({ metric: 'Avg Dispatch to On-Scene (min)', value: data.responseTime.avg_dispatch?.toFixed(2) });
    worksheet.addRow({ metric: 'Avg On-Scene to Transport (min)', value: data.responseTime.avg_onscene_transport?.toFixed(2) });
    worksheet.addRow({ metric: 'Avg Transport to Hospital (min)', value: data.responseTime.avg_transport_hospital?.toFixed(2) });
    worksheet.addRow({ metric: 'Avg Total Response Time (min)', value: data.responseTime.avg_total_response?.toFixed(2) });
    worksheet.addRow({ metric: 'Total Calls', value: data.responseTime.total_calls });

    // Patient Outcomes Section
    worksheet.addRow({});
    worksheet.addRow({ metric: 'PATIENT OUTCOME METRICS', value: '' });
    worksheet.addRow({ metric: 'Total Patients', value: data.patientOutcomes.total_patients });
    worksheet.addRow({ metric: 'Mortality Rate (%)', value: data.patientOutcomes.mortality_rate });
    worksheet.addRow({ metric: 'ICU Admissions', value: data.patientOutcomes.icu_admissions });
    worksheet.addRow({ metric: 'Avg Length of Stay (days)', value: data.patientOutcomes.avg_los_days?.toFixed(2) });
    worksheet.addRow({ metric: 'Avg Patient Satisfaction', value: data.patientOutcomes.avg_satisfaction?.toFixed(2) });

    // Network Performance Section
    worksheet.addRow({});
    worksheet.addRow({ metric: 'NETWORK PERFORMANCE METRICS', value: '' });
    if (Array.isArray(data.networkPerformance)) {
      data.networkPerformance.forEach(row => {
        worksheet.addRow({ metric: `${row.network_type} - Avg Latency (ms)`, value: row.avg_latency?.toFixed(2) });
        worksheet.addRow({ metric: `${row.network_type} - Avg Packet Loss (%)`, value: row.avg_packet_loss?.toFixed(2) });
      });
    }

    // Hospital Capacity Section
    worksheet.addRow({});
    worksheet.addRow({ metric: 'HOSPITAL CAPACITY METRICS', value: '' });
    if (Array.isArray(data.hospitalCapacity)) {
      data.hospitalCapacity.forEach(row => {
        worksheet.addRow({ metric: `${row.hospital} - Avg Bed Utilization (%)`, value: row.avg_bed_utilization?.toFixed(2) });
        worksheet.addRow({ metric: `${row.hospital} - Avg ED Wait Time (min)`, value: row.avg_ed_wait_time?.toFixed(2) });
      });
    }

    worksheet.addRow({});
    worksheet.addRow({ metric: 'Report Generated', value: data.generatedAt });

    await workbook.xlsx.writeFile(path.join(this.reportsDir, filename));
  }

  async generatePDFReport(data, filename, reportType) {
    const html = this.generateHTMLReport(data, reportType);
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    await page.setContent(html);
    await page.pdf({
      path: path.join(this.reportsDir, filename),
      format: 'A4',
      margin: { top: '0.5in', right: '0.5in', bottom: '0.5in', left: '0.5in' }
    });
    await browser.close();
  }

  async generateCSVReport(data, filename) {
    let csv = 'Metric,Value\n';

    // Response Time
    csv += 'RESPONSE TIME METRICS\n';
    csv += `Avg Dispatch to On-Scene (min),${data.responseTime.avg_dispatch?.toFixed(2) || 'N/A'}\n`;
    csv += `Avg On-Scene to Transport (min),${data.responseTime.avg_onscene_transport?.toFixed(2) || 'N/A'}\n`;
    csv += `Avg Transport to Hospital (min),${data.responseTime.avg_transport_hospital?.toFixed(2) || 'N/A'}\n`;
    csv += `Avg Total Response Time (min),${data.responseTime.avg_total_response?.toFixed(2) || 'N/A'}\n`;
    csv += `Total Calls,${data.responseTime.total_calls || 'N/A'}\n`;

    // Patient Outcomes
    csv += 'PATIENT OUTCOME METRICS\n';
    csv += `Total Patients,${data.patientOutcomes.total_patients || 'N/A'}\n`;
    csv += `Mortality Rate (%),${data.patientOutcomes.mortality_rate?.toFixed(2) || 'N/A'}\n`;

    fs.writeFileSync(path.join(this.reportsDir, filename), csv);
  }

  generateHTMLReport(data, reportType) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { color: #333; border-bottom: 3px solid #007bff; padding-bottom: 10px; }
          h2 { color: #555; margin-top: 20px; }
          table { width: 100%; border-collapse: collapse; margin: 15px 0; }
          th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
          th { background-color: #007bff; color: white; }
          tr:nth-child(even) { background-color: #f9f9f9; }
          .metric { font-weight: bold; color: #333; }
          .value { color: #0066cc; font-weight: bold; }
          .footer { margin-top: 30px; color: #666; font-size: 0.9em; }
        </style>
      </head>
      <body>
        <h1>${reportType} Report - 5G Emergency Response Network</h1>
        <p><strong>Report Period:</strong> ${data.reportPeriod}</p>
        <p><strong>Generated:</strong> ${data.generatedAt}</p>

        <h2>Response Time Analytics</h2>
        <table>
          <tr><th>Metric</th><th>Value</th></tr>
          <tr><td class="metric">Avg Dispatch to On-Scene</td><td class="value">${data.responseTime.avg_dispatch?.toFixed(2) || 'N/A'} min</td></tr>
          <tr><td class="metric">Avg On-Scene to Transport</td><td class="value">${data.responseTime.avg_onscene_transport?.toFixed(2) || 'N/A'} min</td></tr>
          <tr><td class="metric">Avg Transport to Hospital</td><td class="value">${data.responseTime.avg_transport_hospital?.toFixed(2) || 'N/A'} min</td></tr>
          <tr><td class="metric">Total Calls</td><td class="value">${data.responseTime.total_calls || 'N/A'}</td></tr>
        </table>

        <h2>Patient Outcome Metrics</h2>
        <table>
          <tr><th>Metric</th><th>Value</th></tr>
          <tr><td class="metric">Total Patients</td><td class="value">${data.patientOutcomes.total_patients || 'N/A'}</td></tr>
          <tr><td class="metric">Mortality Rate</td><td class="value">${data.patientOutcomes.mortality_rate?.toFixed(2) || 'N/A'}%</td></tr>
          <tr><td class="metric">ICU Admissions</td><td class="value">${data.patientOutcomes.icu_admissions || 'N/A'}</td></tr>
          <tr><td class="metric">Avg Length of Stay</td><td class="value">${data.patientOutcomes.avg_los_days?.toFixed(2) || 'N/A'} days</td></tr>
        </table>

        <h2>Network Performance</h2>
        <table>
          <tr><th>Network Type</th><th>Avg Latency (ms)</th><th>Avg Packet Loss (%)</th></tr>
          ${Array.isArray(data.networkPerformance) ? data.networkPerformance.map(row => 
            `<tr><td>${row.network_type}</td><td>${row.avg_latency?.toFixed(2) || 'N/A'}</td><td>${row.avg_packet_loss?.toFixed(2) || 'N/A'}</td></tr>`
          ).join('') : '<tr><td colspan="3">No data</td></tr>'}
        </table>

        <div class="footer">
          <p>This report was automatically generated by the 5G Emergency Response Analytics System</p>
        </div>
      </body>
      </html>
    `;
  }

  async sendReportEmail(recipients, filename, reportName) {
    if (!recipients || recipients.length === 0) return;

    const filePath = path.join(this.reportsDir, filename);
    try {
      await this.transporter.sendMail({
        from: process.env.REPORT_EMAIL_FROM,
        to: recipients.join(','),
        subject: `${reportName} - 5G Emergency Response Analytics Report`,
        text: `Please find attached your ${reportName}.`,
        attachments: [{
          filename: filename,
          path: filePath
        }]
      });
      logger.info(`Report email sent to ${recipients.join(',')}`);
    } catch (error) {
      logger.error(`Error sending report email: ${error.message}`);
    }
  }
}

module.exports = new ReportGenerator();


const { faker } = require('@faker-js/faker');
const pool = require('../src/database/pool');
const logger = require('../src/utils/logger');

async function seedData() {
  try {
    logger.info('Starting data seeding...');

    // Create ambulance stations
    const stationIds = [];
    for (let i = 0; i < 5; i++) {
      const result = await pool.query(`
        INSERT INTO ambulance_stations (name, location_name, latitude, longitude, address, phone, active)
        VALUES ($1, $2, $3, $4, $5, $6, true)
        RETURNING id
      `, [
        `Station ${i + 1}`,
        `Station ${i + 1} Location`,
        faker.location.latitude(),
        faker.location.longitude(),
        faker.location.streetAddress(),
        faker.phone.number()
      ]);
      stationIds.push(result.rows[0].id);
    }
    logger.info(`✓ Created 5 ambulance stations`);

    // Create ambulances
    const ambulanceIds = [];
    for (let i = 0; i < 20; i++) {
      const result = await pool.query(`
        INSERT INTO ambulances (call_sign, station_id, vehicle_type, registration_plate, active, commissioned_date)
        VALUES ($1, $2, $3, $4, true, CURRENT_DATE - INTERVAL '1 year' * random())
        RETURNING id
      `, [
        `AMB-${String(i + 1).padStart(3, '0')}`,
        stationIds[i % stationIds.length],
        faker.helpers.arrayElement(['Type A', 'Type B', 'Type C']),
        faker.vehicle.vrm(),
      ]);
      ambulanceIds.push(result.rows[0].id);
    }
    logger.info(`✓ Created 20 ambulances`);

    // Create hospitals
    const hospitalIds = [];
    for (let i = 0; i < 8; i++) {
      const result = await pool.query(`
        INSERT INTO hospitals (name, location_name, latitude, longitude, address, phone, total_beds, icu_beds, trauma_beds, cardiac_beds, active)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true)
        RETURNING id
      `, [
        `Hospital ${i + 1}`,
        `Hospital ${i + 1} Location`,
        faker.location.latitude(),
        faker.location.longitude(),
        faker.location.streetAddress(),
        faker.phone.number(),
        faker.number.int({ min: 100, max: 500 }),
        faker.number.int({ min: 10, max: 50 }),
        faker.number.int({ min: 10, max: 30 }),
        faker.number.int({ min: 20, max: 40 })
      ]);
      hospitalIds.push(result.rows[0].id);
    }
    logger.info(`✓ Created 8 hospitals`);

    // Create paramedics
    for (let i = 0; i < stationIds.length * 5; i++) {
      await pool.query(`
        INSERT INTO paramedics (station_id, first_name, last_name, employee_id, role, certification_level, active)
        VALUES ($1, $2, $3, $4, $5, $6, true)
      `, [
        stationIds[i % stationIds.length],
        faker.person.firstName(),
        faker.person.lastName(),
        `PM-${String(i + 1).padStart(5, '0')}`,
        faker.helpers.arrayElement(['Paramedic', 'EMT', 'Advanced EMT']),
        faker.helpers.arrayElement(['Basic', 'Intermediate', 'Advanced'])
      ]);
    }
    logger.info(`✓ Created 25 paramedics`);

    // Create emergency calls and responses for past 30 days
    for (let d = 0; d < 30; d++) {
      const callCount = faker.number.int({ min: 10, max: 30 });
      for (let c = 0; c < callCount; c++) {
        // Create call
        const callDate = new Date();
        callDate.setDate(callDate.getDate() - d);
        callDate.setHours(faker.number.int({ min: 0, max: 23 }));
        callDate.setMinutes(faker.number.int({ min: 0, max: 59 }));

        const callResult = await pool.query(`
          INSERT INTO emergency_calls (call_number, reported_at, call_type, priority, latitude, longitude, location_description)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING id
        `, [
          `CALL-${callDate.getTime()}-${c}`,
          callDate,
          faker.helpers.arrayElement(['Cardiac', 'Trauma', 'Stroke', 'Respiratory', 'Other']),
          faker.number.int({ min: 0, max: 5 }),
          faker.location.latitude(),
          faker.location.longitude(),
          faker.location.streetAddress()
        ]);

        const callId = callResult.rows[0].id;

        // Create response
        const dispatchTime = new Date(callDate);
        const onSceneTime = new Date(dispatchTime.getTime() + faker.number.int({ min: 5, max: 20 }) * 60 * 1000);
        const transportTime = new Date(onSceneTime.getTime() + faker.number.int({ min: 10, max: 30 }) * 60 * 1000);
        const hospitalTime = new Date(transportTime.getTime() + faker.number.int({ min: 10, max: 30 }) * 60 * 1000);

        const responseResult = await pool.query(`
          INSERT INTO responses (call_id, ambulance_id, station_id, response_start_time, on_scene_arrival_time, patient_pickup_time, hospital_arrival_time, network_type)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          RETURNING id
        `, [
          callId,
          ambulanceIds[faker.number.int({ min: 0, max: ambulanceIds.length - 1 })],
          stationIds[faker.number.int({ min: 0, max: stationIds.length - 1 })],
          dispatchTime,
          onSceneTime,
          transportTime,
          hospitalTime,
          faker.helpers.arrayElement(['4G', '5G', 'URLLC'])
        ]);

        const responseId = responseResult.rows[0].id;

        // Create response time analytics
        await pool.query(`
          INSERT INTO response_time_analytics (response_id, dispatch_to_onscene_minutes, onscene_to_transport_minutes, transport_to_hospital_minutes, total_response_time_minutes)
          VALUES ($1, $2, $3, $4, $5)
        `, [
          responseId,
          (onSceneTime - dispatchTime) / 60 / 1000,
          (transportTime - onSceneTime) / 60 / 1000,
          (hospitalTime - transportTime) / 60 / 1000,
          (hospitalTime - dispatchTime) / 60 / 1000
        ]);

        // Create patient
        const patientResult = await pool.query(`
          INSERT INTO patients (call_id, age, gender, primary_condition)
          VALUES ($1, $2, $3, $4)
          RETURNING id
        `, [
          callId,
          faker.number.int({ min: 18, max: 95 }),
          faker.helpers.arrayElement(['M', 'F']),
          faker.helpers.arrayElement(['Cardiac', 'Trauma', 'Stroke', 'Respiratory'])
        ]);

        const patientId = patientResult.rows[0].id;

        // Create patient outcome
        const admission = new Date(hospitalTime);
        const discharge = new Date(admission.getTime() + faker.number.int({ min: 1, max: 10 }) * 24 * 60 * 60 * 1000);
        const mortality = Math.random() < 0.04; // 4% mortality

        await pool.query(`
          INSERT INTO patient_outcomes (patient_id, hospital_id, admission_time, discharge_time, icu_admission, in_hospital_mortality, satisfaction_score, apache_score, sofa_score)
          VALUES ($1, $2, $3, $4          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        `, [
          patientId,
          hospitalIds[faker.number.int({ min: 0, max: hospitalIds.length - 1 })],
          admission,
          mortality ? null : discharge,
          Math.random() < 0.25,
          mortality,
          faker.number.int({ min: 6, max: 10 }),
          faker.number.int({ min: 0, max: 71 }),
          faker.number.int({ min: 0, max: 24 })
        ]);

        // Create network metrics (5-minute samples for 30 minutes after response)
        for (let m = 0; m < 6; m++) {
          const metricTime = new Date(dispatchTime.getTime() + m * 5 * 60 * 1000);
          await pool.query(`
            INSERT INTO network_metrics (response_id, ambulance_id, timestamp, network_type, latency_ms, packet_loss_percent, throughput_mbps, video_lag_ms, connection_stability_percent)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          `, [
            responseId,
            ambulanceIds[faker.number.int({ min: 0, max: ambulanceIds.length - 1 })],
            metricTime,
            faker.helpers.arrayElement(['4G', '5G', 'URLLC']),
            faker.number.int({ min: 5, max: 100 }),
            faker.number.float({ min: 0, max: 2, precision: 0.01 }),
            faker.number.int({ min: 10, max: 500 }),
            faker.number.int({ min: 10, max: 300 }),
            faker.number.float({ min: 95, max: 99.99, precision: 0.01 })
          ]);
        }
      }

      // Create hospital capacity data for the day
      for (const hospitalId of hospitalIds) {
        for (let h = 0; h < 24; h++) {
          const capacityTime = new Date();
          capacityTime.setDate(capacityTime.getDate() - d);
          capacityTime.setHours(h);
          capacityTime.setMinutes(0);

          await pool.query(`
            INSERT INTO hospital_capacity (hospital_id, timestamp, total_occupied_beds, bed_utilization_percent, ed_wait_time_minutes, icu_occupancy, icu_utilization_percent)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
          `, [
            hospitalId,
            capacityTime,
            faker.number.int({ min: 40, max: 450 }),
            faker.number.float({ min: 40, max: 95, precision: 0.1 }),
            faker.number.int({ min: 15, max: 120 }),
            faker.number.int({ min: 5, max: 45 }),
            faker.number.float({ min: 30, max: 90, precision: 0.1 })
          ]);
        }
      }
    }

    logger.info(`✓ Created 30 days of sample data`);
    logger.info('✓ Data seeding completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Error seeding data:', error);
    process.exit(1);
  }
}

seedData();

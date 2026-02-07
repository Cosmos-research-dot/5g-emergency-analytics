const fs = require('fs');
const path = require('path');
const pool = require('../src/database/pool');
const logger = require('../src/utils/logger');

async function runMigrations() {
  try {
    logger.info('Running database migrations...');

    // Read schema.sql
    const schemaPath = path.join(__dirname, '../src/database/schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');

    // Split by semicolon and execute each statement
    const statements = schema.split(';').filter(stmt => stmt.trim());

    for (const statement of statements) {
      if (statement.trim()) {
        try {
          await pool.query(statement);
        } catch (error) {
          // Ignore "already exists" errors
          if (!error.message.includes('already exists')) {
            logger.warn(`Migration warning: ${error.message.substring(0, 100)}`);
          }
        }
      }
    }

    logger.info('✓ Database migrations completed');

    // Refresh materialized views
    try {
      await pool.query('REFRESH MATERIALIZED VIEW CONCURRENTLY mv_response_times');
      await pool.query('REFRESH MATERIALIZED VIEW CONCURRENTLY mv_patient_outcomes_summary');
      await pool.query('REFRESH MATERIALIZED VIEW CONCURRENTLY mv_network_performance_summary');
      logger.info('✓ Materialized views refreshed');
    } catch (error) {
      logger.warn('Could not refresh views (may not exist yet)');
    }

    process.exit(0);
  } catch (error) {
    logger.error('Migration failed:', error);
    process.exit(1);
  }
}

runMigrations();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const http = require('http');
const socketIO = require('socket.io');
require('dotenv').config();

const analyticsEngine = require('./src/analytics/engine');
const reportGenerator = require('./src/reporting/generator');
const databasePool = require('./src/database/pool');
const redisClient = require('./src/cache/redis');
const logger = require('./src/utils/logger');

// Route imports
const metricsRoutes = require('./src/routes/metrics');
const dashboardRoutes = require('./src/routes/dashboards');
const reportRoutes = require('./src/routes/reports');
const analyticsRoutes = require('./src/routes/analytics');
const healthRoutes = require('./src/routes/health');

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(helmet());
app.use(compression());
app.use(cors());
app.use(morgan('combined', { stream: logger.stream }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Static files for dashboards
app.use('/static', express.static('public'));

// API Routes
app.use('/api/health', healthRoutes);
app.use('/api/metrics', metricsRoutes);
app.use('/api/dashboards', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/analytics', analyticsRoutes);

// Real-time WebSocket
io.on('connection', (socket) => {
  logger.info(`Client connected: ${socket.id}`);

  socket.on('subscribe:metrics', (data) => {
    socket.join(`metrics:${data.metricType}`);
    logger.info(`User subscribed to ${data.metricType}`);
  });

  socket.on('unsubscribe:metrics', (data) => {
    socket.leave(`metrics:${data.metricType}`);
  });

  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });
});

// Export io for use in routes/services
app.locals.io = io;

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error(err);
  res.status(err.status || 500).json({
    error: {
      message: err.message,
      status: err.status || 500
    }
  });
});

// Initialize
async function initialize() {
  try {
    // Test database connection
    await databasePool.query('SELECT NOW()');
    logger.info('✓ Database connected');

    // Test Redis connection
    await redisClient.ping();
    logger.info('✓ Redis connected');

    // Initialize analytics engine
    await analyticsEngine.initialize();
    logger.info('✓ Analytics engine initialized');

    // Initialize scheduled jobs
    await reportGenerator.initializeScheduledJobs();
    logger.info('✓ Scheduled jobs initialized');

    const PORT = process.env.PORT || 3000;
    server.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Analytics Dashboard: http://localhost:${PORT}/dashboards`);
      console.log(`📈 API Documentation: http://localhost:${PORT}/api/docs`);
    });

  } catch (error) {
    logger.error('Failed to initialize:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(async () => {
    await databasePool.end();
    await redisClient.disconnect();
    process.exit(0);
  });
});

initialize();

module.exports = { app, server, io };

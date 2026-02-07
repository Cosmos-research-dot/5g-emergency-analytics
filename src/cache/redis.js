const redis = require('redis');
const logger = require('../utils/logger');

const client = redis.createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  db: process.env.REDIS_DB || 0,
  retry_strategy: (options) => {
    if (options.total_retry_time > 1000 * 60 * 60) {
      return new Error('Retry time exhausted');
    }
    if (options.attempt > 10) {
      return undefined;
    }
    return Math.min(options.attempt * 100, 3000);
  }
});

client.on('error', (err) => {
  logger.error('Redis error:', err);
});

client.on('connect', () => {
  logger.info('Redis connected');
});

// Promisified methods
client.getAsync = (key) => {
  return new Promise((resolve, reject) => {
    client.get(key, (err, data) => {
      if (err) reject(err);
      else resolve(data);
    });
  });
};

client.setAsync = (key, value, ttl = null) => {
  return new Promise((resolve, reject) => {
    if (ttl) {
      client.setex(key, ttl, JSON.stringify(value), (err) => {
        if (err) reject(err);
        else resolve('OK');
      });
    } else {
      client.set(key, JSON.stringify(value), (err) => {
        if (err) reject(err);
        else resolve('OK');
      });
    }
  });
};

client.delAsync = (key) => {
  return new Promise((resolve, reject) => {
    client.del(key, (err, count) => {
      if (err) reject(err);
      else resolve(count);
    });
  });
};

client.hgetallAsync = (key) => {
  return new Promise((resolve, reject) => {
    client.hgetall(key, (err, data) => {
      if (err) reject(err);
      else resolve(data);
    });
  });
};

client.incr = (key) => {
  return new Promise((resolve, reject) => {
    client.incr(key, (err, count) => {
      if (err) reject(err);
      else resolve(count);
    });
  });
};

client.ping = () => {
  return new Promise((resolve, reject) => {
    client.ping((err, reply) => {
      if (err) reject(err);
      else resolve(reply);
    });
  });
};

client.disconnect = () => {
  return new Promise((resolve, reject) => {
    client.quit((err) => {
      if (err) reject(err);
      else {
        logger.info('Redis disconnected');
        resolve();
      }
    });
  });
};

module.exports = client;

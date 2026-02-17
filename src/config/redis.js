/**
 * REDIS CONFIGURATION
 * Redis connection setup for caching and concurrency
 */

const redis = require('redis');

let redisClient;

const initRedis = async () => {
  try {
    const redisUri = process.env.REDIS_URI || 'redis://localhost:6379';

    redisClient = redis.createClient({
      url: redisUri,
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 10) {
            console.error('✗ Redis: Max retries exceeded');
            return new Error('Max retries exceeded');
          }
          return retries * 50;
        },
      },
    });

    // Event handlers
    redisClient.on('error', (err) => {
      console.error('✗ Redis Client Error', err);
    });

    redisClient.on('connect', () => {
      console.log('✓ Redis connected');
    });

    redisClient.on('reconnecting', () => {
      console.log('✓ Redis reconnecting...');
    });

    await redisClient.connect();
    return redisClient;
  } catch (error) {
    console.error('✗ Redis initialization failed:', error);
    throw error;
  }
};

const getRedisClient = () => {
  if (!redisClient) {
    throw new Error('Redis client not initialized');
  }
  return redisClient;
};

const closeRedis = async () => {
  try {
    if (redisClient) {
      await redisClient.quit();
      console.log('✓ Redis disconnected');
    }
  } catch (error) {
    console.error('✗ Redis disconnection failed:', error);
  }
};

module.exports = {
  initRedis,
  getRedisClient,
  closeRedis,
};

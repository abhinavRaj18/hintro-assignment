/**
 * CONCURRENCY UTILITIES
 * 
 * Handles distributed locking, race condition prevention, and atomic operations
 * for supporting 10k concurrent users
 */

const redis = require('redis');
const { v4: uuidv4 } = require('uuid');

class ConcurrencyManager {
  constructor(redisClient) {
    this.redis = redisClient;
    this.lockTimeout = 5000; // 5 seconds default
  }

  /**
   * Acquire distributed lock with timeout
   * 
   * Uses Redis SET NX EX for atomic operation
   * Time Complexity: O(1)
   * 
   * @param {string} resource - Resource identifier to lock
   * @param {number} ttl - Lock TTL in milliseconds
   * @returns {Promise<string|null>} Lock token or null if failed
   */
  async acquireLock(resource, ttl = this.lockTimeout) {
    try {
      const lockToken = uuidv4();
      const ttlSeconds = Math.ceil(ttl / 1000);

      const result = await this.redis.set(
        `lock:${resource}`,
        lockToken,
        {
          NX: true,
          EX: ttlSeconds,
        }
      );

      return result ? lockToken : null;
    } catch (error) {
      console.error('Error acquiring lock:', error);
      throw error;
    }
  }

  /**
   * Release lock (only if owned by same token)
   * 
   * Time Complexity: O(1)
   * 
   * @param {string} resource - Resource identifier
   * @param {string} lockToken - Lock token to verify ownership
   * @returns {Promise<boolean>} Success status
   */
  async releaseLock(resource, lockToken) {
    try {
      const script = `
        if redis.call("get", KEYS[1]) == ARGV[1] then
          return redis.call("del", KEYS[1])
        else
          return 0
        end
      `;

      const result = await this.redis.eval(script, {
        keys: [`lock:${resource}`],
        arguments: [lockToken],
      });

      return result === 1;
    } catch (error) {
      console.error('Error releasing lock:', error);
      throw error;
    }
  }

  /**
   * Atomic increment counter with optional max limit
   * 
   * Time Complexity: O(1)
   * 
   * @param {string} key - Counter key
   * @param {number} increment - Amount to increment
   * @param {number} maxValue - Maximum allowed value
   * @returns {Promise<number>} New counter value
   */
  async atomicIncrement(key, increment = 1, maxValue = null) {
    try {
      if (maxValue) {
        const script = `
          local current = redis.call("incr", KEYS[1])
          if current > tonumber(ARGV[1]) then
            redis.call("decr", KEYS[1])
            return -1
          end
          return current
        `;

        return await this.redis.eval(script, {
          keys: [key],
          arguments: [maxValue.toString()],
        });
      } else {
        return await this.redis.incrBy(key, increment);
      }
    } catch (error) {
      console.error('Error in atomic increment:', error);
      throw error;
    }
  }

  /**
   * Atomic decrement counter with minimum check
   * 
   * Time Complexity: O(1)
   */
  async atomicDecrement(key, decrement = 1, minValue = 0) {
    try {
      const script = `
        local current = redis.call("decrby", KEYS[1], tonumber(ARGV[1]))
        if current < tonumber(ARGV[2]) then
          redis.call("incrby", KEYS[1], tonumber(ARGV[1]))
          return -1
        end
        return current
      `;

      return await this.redis.eval(script, {
        keys: [key],
        arguments: [decrement.toString(), minValue.toString()],
      });
    } catch (error) {
      console.error('Error in atomic decrement:', error);
      throw error;
    }
  }

  /**
   * Check and set value (compare-and-swap pattern)
   * 
   * Time Complexity: O(1)
   * 
   * @param {string} key - Key to update
   * @param {string} expectedValue - Expected current value
   * @param {string} newValue - New value to set
   * @returns {Promise<boolean>} Success status
   */
  async compareAndSet(key, expectedValue, newValue) {
    try {
      const script = `
        if redis.call("get", KEYS[1]) == ARGV[1] then
          redis.call("set", KEYS[1], ARGV[2])
          return 1
        else
          return 0
        end
      `;

      const result = await this.redis.eval(script, {
        keys: [key],
        arguments: [expectedValue, newValue],
      });

      return result === 1;
    } catch (error) {
      console.error('Error in compare and set:', error);
      throw error;
    }
  }

  /**
   * Publish event to subscribers (pub/sub pattern)
   * 
   * Time Complexity: O(n) where n = subscribers
   */
  async publish(channel, message) {
    try {
      return await this.redis.publish(channel, JSON.stringify(message));
    } catch (error) {
      console.error('Error publishing to Redis:', error);
      throw error;
    }
  }

  /**
   * Add item to sorted set with score (for rate limiting)
   * 
   * Time Complexity: O(log n)
   */
  async addToSortedSet(key, score, member, ttl = 60) {
    try {
      const pipeline = this.redis.multi();
      pipeline.zadd(key, { score, member });
      pipeline.expire(key, ttl);
      return await pipeline.exec();
    } catch (error) {
      console.error('Error adding to sorted set:', error);
      throw error;
    }
  }

  /**
   * Count items in sorted set within score range (for rate limiting)
   * 
   * Time Complexity: O(log n + k) where k = items in range
   */
  async countInRange(key, minScore, maxScore) {
    try {
      return await this.redis.zcount(key, minScore, maxScore);
    } catch (error) {
      console.error('Error counting in range:', error);
      throw error;
    }
  }

  /**
   * Get value with retry on transient failure
   * 
   * Time Complexity: O(1) per attempt, up to maxRetries
   */
  async getWithRetry(key, maxRetries = 3) {
    let lastError;
    
    for (let i = 0; i < maxRetries; i++) {
      try {
        return await this.redis.get(key);
      } catch (error) {
        lastError = error;
        // Exponential backoff: 10ms, 20ms, 40ms
        await new Promise(resolve => setTimeout(resolve, 10 * Math.pow(2, i)));
      }
    }
    
    throw lastError;
  }
}

module.exports = ConcurrencyManager;

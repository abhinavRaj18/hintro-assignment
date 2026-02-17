/**
 * RATE LIMITER using Redis
 * Implements token bucket algorithm
 */

class RateLimiter {
  /**
   * Check if request is within rate limit
   * 
   * Time Complexity: O(1)
   * Space Complexity: O(n) where n = unique keys
   */
  static async checkRateLimit(redisClient, userId, limit = 100, windowSeconds = 60) {
    try {
      const key = `ratelimit:${userId}:${Math.floor(Date.now() / (windowSeconds * 1000))}`;

      const current = await redisClient.incr(key);

      if (current === 1) {
        // First request in window, set expiry
        await redisClient.expire(key, windowSeconds);
      }

      return current <= limit;
    } catch (error) {
      console.error('Rate limit check error:', error);
      // On error, allow request to proceed (fail open)
      return true;
    }
  }

  /**
   * Get current usage for a user
   * 
   * Time Complexity: O(1)
   */
  static async getCurrentUsage(redisClient, userId, windowSeconds = 60) {
    try {
      const key = `ratelimit:${userId}:${Math.floor(Date.now() / (windowSeconds * 1000))}`;
      const current = await redisClient.get(key);
      return current ? parseInt(current) : 0;
    } catch (error) {
      console.error('Error getting rate limit usage:', error);
      return 0;
    }
  }
}

module.exports = RateLimiter;

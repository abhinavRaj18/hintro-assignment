/**
 * DYNAMIC PRICING ENGINE
 * 
 * Formula: 
 * Price = Base Fare + (Distance Rate × Distance) + (Time Rate × Duration) 
 *         × Surge Multiplier × Time Multiplier × Grouping Discount
 * 
 * Components:
 * 1. Base Fare: Minimum charge per ride
 * 2. Distance Component: Rate per km
 * 3. Time Component: Rate per minute
 * 4. Surge Multiplier: Demand-based (1.0 - 3.0)
 * 5. Time Multiplier: Peak hours (0.8 - 1.5)
 * 6. Grouping Discount: Reduced price for pooled passengers (0.7 - 0.95)
 */

const { v4: uuidv4 } = require('uuid');
const PriceHistory = require('../models/PriceHistory');

class PricingEngine {
  // Pricing constants
  static CONSTANTS = {
    BASE_FARE: 50, // Base fare in rupees
    DISTANCE_RATE: 15, // Per km
    TIME_RATE: 1, // Per minute
    MIN_PRICE: 50,
    MAX_PRICE: 5000,
  };

  /**
   * Calculate dynamic price for a ride
   * 
   * @param {Object} booking - Booking details
   * @param {number} distance - Distance in km
   * @param {number} duration - Duration in minutes
   * @param {number} demandFactor - Current demand level (0.5 - 3.0)
   * @param {number} numberOfPassengers - Passengers in the ride
   * @returns {Object} Price breakdown
   */
  static calculatePrice(booking, distance, duration, demandFactor = 1.0, numberOfPassengers = 1) {
    try {
      // 1. Calculate base distance + time cost
      const distanceCost = distance * this.CONSTANTS.DISTANCE_RATE;
      const timeCost = duration * this.CONSTANTS.TIME_RATE;
      const subtotal = this.CONSTANTS.BASE_FARE + distanceCost + timeCost;

      // 2. Apply surge multiplier (demand-based)
      const surgeMultiplier = this.calculateSurgeMultiplier(demandFactor);

      // 3. Apply time multiplier (peak hours)
      const timeMultiplier = this.calculateTimeMultiplier();

      // 4. Calculate grouping discount
      const groupingDiscount = this.calculateGroupingDiscount(numberOfPassengers);

      // 5. Final calculation
      const priceBeforeDiscount = subtotal * surgeMultiplier * timeMultiplier;
      const finalPrice = priceBeforeDiscount * groupingDiscount;

      // 6. Apply min/max bounds
      const boundedPrice = Math.max(
        this.CONSTANTS.MIN_PRICE,
        Math.min(this.CONSTANTS.MAX_PRICE, finalPrice)
      );

      const pricePerPassenger = boundedPrice / numberOfPassengers;

      return {
        baseFare: this.CONSTANTS.BASE_FARE,
        distance,
        duration,
        distanceCost,
        timeCost,
        subtotal,
        surgeMultiplier,
        timeMultiplier,
        groupingDiscount,
        finalPrice: Math.round(boundedPrice),
        pricePerPassenger: Math.round(pricePerPassenger),
        numberOfPassengers,
        breakdown: {
          base: this.CONSTANTS.BASE_FARE,
          distance: Math.round(distanceCost),
          time: Math.round(timeCost),
          surge: Math.round(priceBeforeDiscount - subtotal),
          discount: Math.round(priceBeforeDiscount - finalPrice),
        },
      };
    } catch (error) {
      console.error('Error calculating price:', error);
      throw error;
    }
  }

  /**
   * Calculate surge multiplier based on demand
   * 
   * Demand Factor mapping:
   * - 0.5: Low demand (0.8x)
   * - 1.0: Normal demand (1.0x)
   * - 1.5: High demand (1.5x)
   * - 2.0: Very high demand (2.5x)
   * - 3.0+: Extreme demand (3.0x)
   * 
   * Time Complexity: O(1)
   */
  static calculateSurgeMultiplier(demandFactor) {
    // Use curve: multiplier = 0.5 + (demand * 0.833)
    // Capped at 3.0
    const multiplier = 0.5 + demandFactor * 0.833;
    return Math.min(3.0, multiplier);
  }

  /**
   * Calculate time multiplier for peak hours
   * 
   * Peak hours:
   * - 7-10 AM (morning rush): 1.3x
   * - 12-2 PM (lunch): 1.1x
   * - 5-8 PM (evening rush): 1.5x
   * - 10 PM-6 AM (night): 1.2x
   * - Off-peak (10 AM-12 PM, 2-5 PM): 0.9x
   * 
   * Time Complexity: O(1)
   */
  static calculateTimeMultiplier() {
    const now = new Date();
    const hour = now.getHours();

    if (hour >= 7 && hour < 10) return 1.3; // Morning rush
    if (hour >= 12 && hour < 14) return 1.1; // Lunch
    if (hour >= 17 && hour < 20) return 1.5; // Evening rush
    if (hour >= 22 || hour < 6) return 1.2; // Night
    if ((hour >= 10 && hour < 12) || (hour >= 14 && hour < 17)) return 0.9; // Off-peak

    return 1.0; // Default
  }

  /**
   * Calculate grouping discount
   * More passengers = better savings
   * 
   * Discount structure:
   * - 1 passenger: 1.0x (no discount)
   * - 2 passengers: 0.90x (10% discount)
   * - 3 passengers: 0.85x (15% discount)
   * - 4+ passengers: 0.75x (25% discount)
   * 
   * Time Complexity: O(1)
   */
  static calculateGroupingDiscount(numberOfPassengers) {
    if (numberOfPassengers <= 1) return 1.0;
    if (numberOfPassengers === 2) return 0.9;
    if (numberOfPassengers === 3) return 0.85;
    return 0.75; // 4+ passengers
  }

  /**
   * Get current demand factor based on active rides
   * 
   * Time Complexity: O(1) - typically cached or updated periodically
   */
  static async getCurrentDemandFactor(totalActiveRides) {
    // Demand factor = (active rides / capacity) * scale
    // Capacity = ~100 concurrent rides for 10k users
    // Scale factor adjusts intensity
    
    const systemCapacity = 100;
    const scale = 2.0;
    
    const demandFactor = Math.min(3.0, (totalActiveRides / systemCapacity) * scale);
    return Math.max(0.5, demandFactor);
  }

  /**
   * Save price calculation to history
   */
  static async savePriceHistory(priceData) {
    try {
      const priceHistory = new PriceHistory({
        priceId: `PRICE_${uuidv4()}`,
        ...priceData,
      });

      await priceHistory.save();
      return priceHistory;
    } catch (error) {
      console.error('Error saving price history:', error);
      throw error;
    }
  }

  /**
   * Get average price for a route (for reference)
   * 
   * Time Complexity: O(n) where n = historical records
   */
  static async getAveragePriceForRoute(distance, duration) {
    try {
      const avgPrice = await PriceHistory.aggregate([
        {
          $match: {
            distance: { $gte: distance * 0.8, $lte: distance * 1.2 },
            duration: { $gte: duration * 0.8, $lte: duration * 1.2 },
          },
        },
        {
          $group: {
            _id: null,
            avgPrice: { $avg: '$finalPrice' },
            count: { $sum: 1 },
          },
        },
      ]);

      return avgPrice.length > 0 ? avgPrice[0] : { avgPrice: 0, count: 0 };
    } catch (error) {
      console.error('Error getting average price:', error);
      return { avgPrice: 0, count: 0 };
    }
  }
}

module.exports = PricingEngine;

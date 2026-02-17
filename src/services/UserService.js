/**
 * USER SERVICE
 * Handles user-related business logic
 */

const User = require('../models/User');
const IDGenerator = require('../utils/idGenerator');

class UserService {
  /**
   * Create a new user
   * Time Complexity: O(1)
   */
  static async createUser(userData) {
    try {
      const userId = IDGenerator.generateUserId();

      const user = new User({
        userId,
        ...userData,
      });

      await user.save();
      return user;
    } catch (error) {
      if (error.code === 11000) {
        throw new Error('User with this email already exists');
      }
      throw error;
    }
  }

  /**
   * Get user by ID
   * Time Complexity: O(1) with indexing
   */
  static async getUserById(userId) {
    try {
      return await User.findOne({ userId });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get user by email
   * Time Complexity: O(1) with indexing
   */
  static async getUserByEmail(email) {
    try {
      return await User.findOne({ email });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update user location
   * Time Complexity: O(1)
   */
  static async updateUserLocation(userId, latitude, longitude) {
    try {
      return await User.findOneAndUpdate(
        { userId },
        {
          currentLocation: {
            latitude,
            longitude,
          },
        },
        { new: true }
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update user online status
   * Time Complexity: O(1)
   */
  static async updateUserStatus(userId, isOnline, socketId = null) {
    try {
      return await User.findOneAndUpdate(
        { userId },
        {
          isOnline,
          socketId: isOnline ? socketId : null,
        },
        { new: true }
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all available drivers
   * Time Complexity: O(n) where n = drivers
   */
  static async getAvailableDrivers(limit = 100) {
    try {
      return await User.find({
        role: 'driver',
        isOnline: true,
        isActive: true,
      }).limit(limit);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get nearby passengers
   * Time Complexity: O(n) where n = passengers
   */
  static async getNearbyPassengers(latitude, longitude, radiusKm = 2) {
    try {
      // Using geospatial query with bounding box approximation
      const latChange = radiusKm / 111;
      const lonChange = radiusKm / (111 * Math.cos((latitude * Math.PI) / 180));

      return await User.find({
        role: 'passenger',
        isOnline: true,
        'currentLocation.latitude': {
          $gte: latitude - latChange,
          $lte: latitude + latChange,
        },
        'currentLocation.longitude': {
          $gte: longitude - lonChange,
          $lte: longitude + lonChange,
        },
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update user ride statistics
   * Time Complexity: O(1)
   */
  static async updateRideStats(userId, totalRides, rating) {
    try {
      return await User.findOneAndUpdate(
        { userId },
        {
          totalRides,
          rating,
        },
        { new: true }
      );
    } catch (error) {
      throw error;
    }
  }
}

module.exports = UserService;

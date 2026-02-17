/**
 * USER CONTROLLER
 * Handles user-related API endpoints
 */

const UserService = require('../services/UserService');
const ResponseFormatter = require('../utils/responseFormatter');
const IDGenerator = require('../utils/idGenerator');

class UserController {
  /**
   * Register a new user
   * POST /api/users/register
   */
  static async register(req, res) {
    try {
      const { name, email, phone, role = 'passenger', pickupLocation, dropoffLocation } = req.body;

      if (!name || !email || !phone) {
        return res.status(400).json(
          ResponseFormatter.error('Missing required fields', 400)
        );
      }

      const user = await UserService.createUser({
        name,
        email,
        phone,
        role,
        currentLocation: pickupLocation || { latitude: 0, longitude: 0 },
        pickupLocation,
        dropoffLocation,
      });

      return res.status(201).json(ResponseFormatter.success(user, 'User registered successfully', 201));
    } catch (error) {
      console.error('Register error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Get user profile
   * GET /api/users/:userId
   */
  static async getUserProfile(req, res) {
    try {
      const { userId } = req.params;

      const user = await UserService.getUserById(userId);
      if (!user) {
        return res.status(404).json(ResponseFormatter.error('User not found', 404));
      }

      return res.json(ResponseFormatter.success(user, 'User profile retrieved'));
    } catch (error) {
      console.error('Get profile error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Update user location
   * PUT /api/users/:userId/location
   */
  static async updateLocation(req, res) {
    try {
      const { userId } = req.params;
      const { latitude, longitude } = req.body;

      if (latitude === undefined || longitude === undefined) {
        return res.status(400).json(
          ResponseFormatter.error('Latitude and longitude are required', 400)
        );
      }

      const user = await UserService.updateUserLocation(userId, latitude, longitude);
      if (!user) {
        return res.status(404).json(ResponseFormatter.error('User not found', 404));
      }

      return res.json(ResponseFormatter.success(user, 'Location updated'));
    } catch (error) {
      console.error('Update location error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Update user online status
   * PUT /api/users/:userId/status
   */
  static async updateStatus(req, res) {
    try {
      const { userId } = req.params;
      const { isOnline, socketId } = req.body;

      const user = await UserService.updateUserStatus(userId, isOnline, socketId);
      if (!user) {
        return res.status(404).json(ResponseFormatter.error('User not found', 404));
      }

      return res.json(ResponseFormatter.success(user, 'Status updated'));
    } catch (error) {
      console.error('Update status error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Get available drivers
   * GET /api/users/drivers/available
   */
  static async getAvailableDrivers(req, res) {
    try {
      const { limit = 100 } = req.query;

      const drivers = await UserService.getAvailableDrivers(parseInt(limit));

      return res.json(ResponseFormatter.success(drivers, 'Available drivers retrieved'));
    } catch (error) {
      console.error('Get drivers error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Get nearby passengers
   * GET /api/users/passengers/nearby
   */
  static async getNearbyPassengers(req, res) {
    try {
      const { latitude, longitude, radius = 2 } = req.query;

      if (!latitude || !longitude) {
        return res.status(400).json(
          ResponseFormatter.error('Latitude and longitude are required', 400)
        );
      }

      const passengers = await UserService.getNearbyPassengers(
        parseFloat(latitude),
        parseFloat(longitude),
        parseFloat(radius)
      );

      return res.json(ResponseFormatter.success(passengers, 'Nearby passengers retrieved'));
    } catch (error) {
      console.error('Get nearby passengers error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }
}

module.exports = UserController;

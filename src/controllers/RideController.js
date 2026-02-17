/**
 * RIDE CONTROLLER
 * Handles ride and booking API endpoints
 */

const RideService = require('../services/RideService');
const PricingEngine = require('../algorithms/PricingEngine');
const ResponseFormatter = require('../utils/responseFormatter');

class RideController {
  /**
   * Request a ride
   * POST /api/rides/request
   */
  static async requestRide(req, res) {
    try {
      const {
        userId,
        pickupLocation,
        dropoffLocation,
        luggageSize = 'small',
      } = req.body;

      if (!userId || !pickupLocation || !dropoffLocation) {
        return res.status(400).json(
          ResponseFormatter.error('Missing required fields', 400)
        );
      }

      // Validate location format
      if (!pickupLocation.latitude || !pickupLocation.longitude) {
        return res.status(400).json(
          ResponseFormatter.error('Invalid pickup location', 400)
        );
      }

      if (!dropoffLocation.latitude || !dropoffLocation.longitude) {
        return res.status(400).json(
          ResponseFormatter.error('Invalid dropoff location', 400)
        );
      }

      // Create booking
      const booking = await RideService.createBooking({
        userId,
        pickupLocation,
        dropoffLocation,
        luggageSize,
      });

      return res.status(201).json(
        ResponseFormatter.success(booking, 'Ride requested successfully', 201)
      );
    } catch (error) {
      console.error('Request ride error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Get booking details
   * GET /api/rides/bookings/:bookingId
   */
  static async getBookingDetails(req, res) {
    try {
      const { bookingId } = req.params;

      const booking = await RideService.getBookingById(bookingId);
      if (!booking) {
        return res.status(404).json(ResponseFormatter.error('Booking not found', 404));
      }

      return res.json(ResponseFormatter.success(booking, 'Booking retrieved'));
    } catch (error) {
      console.error('Get booking error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Get user bookings
   * GET /api/rides/user/:userId/bookings
   */
  static async getUserBookings(req, res) {
    try {
      const { userId } = req.params;
      const { status, limit = 10 } = req.query;

      const bookings = await RideService.getUserBookings(
        userId,
        status,
        parseInt(limit)
      );

      return res.json(ResponseFormatter.success(bookings, 'User bookings retrieved'));
    } catch (error) {
      console.error('Get user bookings error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Cancel booking
   * POST /api/rides/bookings/:bookingId/cancel
   */
  static async cancelBooking(req, res) {
    try {
      const { bookingId } = req.params;
      const { reason } = req.body;

      const booking = await RideService.cancelBooking(bookingId, reason);

      return res.json(ResponseFormatter.success(booking, 'Booking cancelled'));
    } catch (error) {
      console.error('Cancel booking error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Get ride details
   * GET /api/rides/:rideId
   */
  static async getRideDetails(req, res) {
    try {
      const { rideId } = req.params;

      const ride = await RideService.getRideById(rideId);
      if (!ride) {
        return res.status(404).json(ResponseFormatter.error('Ride not found', 404));
      }

      return res.json(ResponseFormatter.success(ride, 'Ride details retrieved'));
    } catch (error) {
      console.error('Get ride details error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Complete ride
   * POST /api/rides/:rideId/complete
   */
  static async completeRide(req, res) {
    try {
      const { rideId } = req.params;
      const { distance, duration } = req.body;

      if (!distance || !duration) {
        return res.status(400).json(
          ResponseFormatter.error('Distance and duration are required', 400)
        );
      }

      const ride = await RideService.completeRide(rideId, distance, duration);

      return res.json(ResponseFormatter.success(ride, 'Ride completed'));
    } catch (error) {
      console.error('Complete ride error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Get active rides
   * GET /api/rides/active
   */
  static async getActiveRides(req, res) {
    try {
      const { limit = 100 } = req.query;

      const rides = await RideService.getActiveRides(parseInt(limit));

      return res.json(ResponseFormatter.success(rides, 'Active rides retrieved'));
    } catch (error) {
      console.error('Get active rides error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Calculate fare estimate
   * POST /api/rides/fare-estimate
   */
  static async calculateFareEstimate(req, res) {
    try {
      const {
        distance = 5,
        duration = 15,
        numberOfPassengers = 1,
        demandFactor = 1.0,
      } = req.body;

      const priceData = PricingEngine.calculatePrice(
        {},
        distance,
        duration,
        demandFactor,
        numberOfPassengers
      );

      return res.json(ResponseFormatter.success(priceData, 'Fare estimate calculated'));
    } catch (error) {
      console.error('Fare estimate error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }
}

module.exports = RideController;

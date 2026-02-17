/**
 * RIDE SERVICE
 * Manages ride lifecycle and operations
 */

const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const IDGenerator = require('../utils/idGenerator');
const RideMatchingEngine = require('../algorithms/RideMatchingEngine');
const PricingEngine = require('../algorithms/PricingEngine');
const CabService = require('./CabService');

class RideService {
  /**
   * Create a new ride booking request
   * Time Complexity: O(1)
   */
  static async createBooking(bookingData) {
    try {
      const bookingId = IDGenerator.generateBookingId();

      const booking = new Booking({
        bookingId,
        status: 'requested',
        ...bookingData,
      });

      await booking.save();
      return booking;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get booking by ID
   * Time Complexity: O(1)
   */
  static async getBookingById(bookingId) {
    try {
      return await Booking.findOne({ bookingId });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get user bookings
   * Time Complexity: O(n log n)
   */
  static async getUserBookings(userId, status = null, limit = 10) {
    try {
      const query = { userId };
      if (status) query.status = status;

      return await Booking.find(query).sort({ createdAt: -1 }).limit(limit);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Create a new ride group
   * Time Complexity: O(1)
   */
  static async createRide(rideData) {
    try {
      const rideId = IDGenerator.generateRideId();

      const ride = new Ride({
        rideId,
        status: 'pooling',
        ...rideData,
      });

      await ride.save();
      return ride;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get ride by ID
   * Time Complexity: O(1)
   */
  static async getRideById(rideId) {
    try {
      return await Ride.findOne({ rideId });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Match pending bookings to rides
   * 
   * Time Complexity: O(n² * m) where n = passengers, m = cabs
   * This is the core matching algorithm
   */
  static async matchPendingBookings(pendingBookings, availableCabs, demandFactor = 1.0) {
    try {
      const createdRides = [];

      // Run matching algorithm
      const rideGroups = RideMatchingEngine.matchPassengersToRides(
        pendingBookings,
        availableCabs
      );

      // For each matched group, create/update ride
      for (const group of rideGroups) {
        let ride;

        if (group.rideId && await this.getRideById(group.rideId)) {
          // Update existing ride
          ride = await Ride.findOneAndUpdate(
            { rideId: group.rideId },
            { passengers: group.passengers },
            { new: true }
          );
        } else {
          // Create new ride
          ride = await this.createRide({
            cabId: group.cabId,
            passengers: group.passengers,
            status: 'pooling',
          });
        }

        // Calculate pricing for each passenger
        for (const passenger of ride.passengers) {
          if (!passenger.dynamicPrice) {
            const priceData = PricingEngine.calculatePrice(
              passenger,
              5, // Estimated 5 km
              15, // Estimated 15 minutes
              demandFactor,
              ride.passengers.length
            );

            passenger.dynamicPrice = priceData.finalPrice;
            passenger.baseFare = priceData.baseFare;
          }
        }

        await ride.save();
        createdRides.push(ride);

        // Update booking status
        for (const passenger of ride.passengers) {
          await Booking.findOneAndUpdate(
            { userId: passenger.userId },
            {
              rideId: ride.rideId,
              cabId: ride.cabId,
              status: 'accepted',
              dynamicPrice: passenger.dynamicPrice,
            }
          );
        }
      }

      return createdRides;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Assign cab to ride
   * Time Complexity: O(1)
   */
  static async assignCabToRide(rideId, cabId) {
    try {
      return await Ride.findOneAndUpdate(
        { rideId },
        {
          cabId,
          status: 'assigned',
        },
        { new: true }
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update ride status
   * Time Complexity: O(1)
   */
  static async updateRideStatus(rideId, status) {
    try {
      return await Ride.findOneAndUpdate(
        { rideId },
        { status },
        { new: true }
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * Cancel booking and ride
   * Time Complexity: O(n) where n = passengers in ride
   */
  static async cancelBooking(bookingId, reason = 'User cancelled') {
    try {
      const booking = await Booking.findOne({ bookingId });
      if (!booking) throw new Error('Booking not found');

      // Update booking status
      await Booking.findOneAndUpdate(
        { bookingId },
        {
          status: 'cancelled',
          cancelledAt: new Date(),
          cancellationReason: reason,
        }
      );

      // If ride exists, check if we need to cancel it
      if (booking.rideId) {
        const ride = await Ride.findOne({ rideId: booking.rideId });
        if (ride) {
          // Remove passenger from ride
          ride.passengers = ride.passengers.filter(p => p.userId !== booking.userId);

          // If no passengers left, cancel ride
          if (ride.passengers.length === 0) {
            await Ride.findOneAndUpdate(
              { rideId: booking.rideId },
              { status: 'cancelled' }
            );
          } else {
            await ride.save();
          }
        }
      }

      return booking;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Complete ride
   * Time Complexity: O(n) where n = passengers
   */
  static async completeRide(rideId, distance, duration) {
    try {
      const ride = await Ride.findOne({ rideId });
      if (!ride) throw new Error('Ride not found');

      // Update ride status
      await Ride.findOneAndUpdate(
        { rideId },
        {
          status: 'completed',
          totalDistance: distance,
          estimatedDuration: duration,
          actualDuration: duration,
          completedAt: new Date(),
        }
      );

      // Mark all bookings as completed
      for (const passenger of ride.passengers) {
        await Booking.findOneAndUpdate(
          { userId: passenger.userId, rideId },
          {
            status: 'completed',
            completedAt: new Date(),
          }
        );
      }

      return ride;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get active rides
   * Time Complexity: O(n log n)
   */
  static async getActiveRides(limit = 100) {
    try {
      return await Ride.find({
        status: { $in: ['pooling', 'assigned', 'in-transit'] },
      })
        .sort({ createdAt: -1 })
        .limit(limit);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get pending bookings for matching
   * Time Complexity: O(n)
   */
  static async getPendingBookings(limit = 1000) {
    try {
      return await Booking.find({
        status: 'requested',
      })
        .sort({ createdAt: 1 })
        .limit(limit);
    } catch (error) {
      throw error;
    }
  }
}

module.exports = RideService;

/**
 * CAB SERVICE
 * Manages cab operations and availability
 */

const Cab = require('../models/Cab');
const IDGenerator = require('../utils/idGenerator');

class CabService {
  /**
   * Create a new cab
   * Time Complexity: O(1)
   */
  static async createCab(cabData) {
    try {
      const cabId = IDGenerator.generateCabId();

      const cab = new Cab({
        cabId,
        ...cabData,
      });

      await cab.save();
      return cab;
    } catch (error) {
      if (error.code === 11000) {
        throw new Error('Cab with this registration number already exists');
      }
      throw error;
    }
  }

  /**
   * Get cab by ID
   * Time Complexity: O(1)
   */
  static async getCabById(cabId) {
    try {
      return await Cab.findOne({ cabId });
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get available cabs
   * Time Complexity: O(n) where n = available cabs
   */
  static async getAvailableCabs(limit = 100) {
    try {
      return await Cab.find({
        status: 'available',
        isOnline: true,
      }).limit(limit);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update cab location (for real-time tracking)
   * Time Complexity: O(1)
   */
  static async updateCabLocation(cabId, latitude, longitude) {
    try {
      return await Cab.findOneAndUpdate(
        { cabId },
        {
          'currentLocation.latitude': latitude,
          'currentLocation.longitude': longitude,
          'currentLocation.updatedAt': new Date(),
        },
        { new: true }
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update cab status
   * Time Complexity: O(1)
   */
  static async updateCabStatus(cabId, status) {
    try {
      return await Cab.findOneAndUpdate(
        { cabId },
        { status },
        { new: true }
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * Add passenger to cab
   * Time Complexity: O(1)
   */
  static async addPassengerToCab(cabId, passengerData) {
    try {
      return await Cab.findOneAndUpdate(
        { cabId },
        {
          $push: {
            currentPassengers: passengerData,
          },
        },
        { new: true }
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * Remove passenger from cab
   * Time Complexity: O(1)
   */
  static async removePassengerFromCab(cabId, userId) {
    try {
      return await Cab.findOneAndUpdate(
        { cabId },
        {
          $pull: {
            currentPassengers: { userId },
          },
        },
        { new: true }
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get current occupancy
   * Time Complexity: O(1)
   */
  static async getCurrentOccupancy(cabId) {
    try {
      const cab = await Cab.findOne({ cabId });
      return cab ? cab.currentPassengers.length : 0;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check if cab has capacity for more passengers
   * Time Complexity: O(1)
   */
  static async hasCapacity(cabId) {
    try {
      const cab = await Cab.findOne({ cabId });
      if (!cab) return false;
      return cab.currentPassengers.length < cab.capacity;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update cab online status
   * Time Complexity: O(1)
   */
  static async updateCabOnlineStatus(cabId, isOnline) {
    try {
      return await Cab.findOneAndUpdate(
        { cabId },
        { isOnline },
        { new: true }
      );
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get cabs by driver ID
   * Time Complexity: O(n)
   */
  static async getCabsByDriverId(driverId) {
    try {
      return await Cab.find({ driverId });
    } catch (error) {
      throw error;
    }
  }
}

module.exports = CabService;

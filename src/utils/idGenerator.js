const { v4: uuidv4 } = require('uuid');

/**
 * Generate unique IDs for various entities
 */
class IDGenerator {
  static generateUserId() {
    return `USER_${Date.now()}_${uuidv4().slice(0, 8)}`;
  }

  static generateCabId() {
    return `CAB_${Date.now()}_${uuidv4().slice(0, 8)}`;
  }

  static generateRideId() {
    return `RIDE_${Date.now()}_${uuidv4().slice(0, 8)}`;
  }

  static generateBookingId() {
    return `BOOK_${Date.now()}_${uuidv4().slice(0, 8)}`;
  }

  static generatePriceId() {
    return `PRICE_${uuidv4()}`;
  }
}

module.exports = IDGenerator;

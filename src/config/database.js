/**
 * DATABASE CONFIGURATION
 * MongoDB connection setup and initialization
 */

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/airport-ride-pooling';

    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('✓ MongoDB connected successfully');

    // Create indexes
    await createIndexes();

    return mongoose.connection;
  } catch (error) {
    console.error('✗ MongoDB connection failed:', error);
    process.exit(1);
  }
};

/**
 * Create database indexes for performance
 * This ensures O(1) lookups for frequently queried fields
 */
const createIndexes = async () => {
  try {
    const User = require('../models/User');
    const Cab = require('../models/Cab');
    const Ride = require('../models/Ride');
    const Booking = require('../models/Booking');

    // User indexes
    await User.collection.createIndex({ role: 1, isOnline: 1 });
    await User.collection.createIndex({ userId: 1 });
    await User.collection.createIndex({ email: 1 });

    // Cab indexes
    await Cab.collection.createIndex({ status: 1, isOnline: 1 });
    await Cab.collection.createIndex({ driverId: 1 });
    await Cab.collection.createIndex({ cabId: 1 });

    // Ride indexes
    await Ride.collection.createIndex({ status: 1, createdAt: -1 });
    await Ride.collection.createIndex({ cabId: 1, status: 1 });
    await Ride.collection.createIndex({ rideId: 1 });

    // Booking indexes
    await Booking.collection.createIndex({ userId: 1, status: 1 });
    await Booking.collection.createIndex({ status: 1, createdAt: -1 });
    await Booking.collection.createIndex({ bookingId: 1 });

    console.log('✓ Database indexes created');
  } catch (error) {
    console.error('✗ Index creation failed:', error);
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    console.log('✓ MongoDB disconnected');
  } catch (error) {
    console.error('✗ MongoDB disconnection failed:', error);
  }
};

module.exports = {
  connectDB,
  disconnectDB,
};

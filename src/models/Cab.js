const mongoose = require('mongoose');

const cabSchema = new mongoose.Schema(
  {
    cabId: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    driverId: {
      type: String,
      required: true,
      index: true,
    },
    registrationNumber: {
      type: String,
      required: true,
      unique: true,
    },
    model: String,
    color: String,
    capacity: {
      type: Number,
      required: true,
      min: 2,
      max: 8,
    },
    luggageCapacity: {
      type: String,
      enum: ['small', 'medium', 'large'],
      default: 'large',
    },
    currentLocation: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
      updatedAt: { type: Date, default: Date.now },
    },
    status: {
      type: String,
      enum: ['available', 'assigned', 'in-transit', 'offline'],
      default: 'available',
      index: true,
    },
    currentPassengers: [
      {
        userId: String,
        pickupLocation: {
          latitude: Number,
          longitude: Number,
        },
        dropoffLocation: {
          latitude: Number,
          longitude: Number,
        },
        luggageSize: String,
        boardedAt: Date,
        status: {
          type: String,
          enum: ['waiting', 'boarded', 'completed'],
          default: 'waiting',
        },
      },
    ],
    totalRides: {
      type: Number,
      default: 0,
    },
    rating: {
      type: Number,
      default: 5.0,
      min: 1,
      max: 5,
    },
    isOnline: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for faster cab lookups
cabSchema.index({ status: 1, isOnline: 1, 'currentLocation.latitude': 1, 'currentLocation.longitude': 1 });

module.exports = mongoose.model('Cab', cabSchema);

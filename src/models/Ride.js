const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema(
  {
    rideId: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    cabId: {
      type: String,
      index: true,
    },
    passengers: [
      {
        userId: {
          type: String,
          required: true,
        },
        pickupLocation: {
          latitude: { type: Number, required: true },
          longitude: { type: Number, required: true },
          address: String,
        },
        dropoffLocation: {
          latitude: { type: Number, required: true },
          longitude: { type: Number, required: true },
          address: String,
        },
        luggageSize: {
          type: String,
          enum: ['small', 'medium', 'large'],
        },
        estimatedDetour: Number,
        baseFare: Number,
        dynamicPrice: Number,
        status: {
          type: String,
          enum: ['requested', 'accepted', 'boarded', 'completed', 'cancelled'],
          default: 'requested',
        },
        joinedAt: { type: Date, default: Date.now },
        boardedAt: Date,
        completedAt: Date,
      },
    ],
    status: {
      type: String,
      enum: ['pooling', 'assigned', 'in-transit', 'completed', 'cancelled'],
      default: 'pooling',
      index: true,
    },
    totalDistance: Number,
    estimatedDuration: Number,
    actualDuration: Number,
    totalFare: Number,
    deviationPercentage: Number,
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    completedAt: Date,
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient status and time-based queries
rideSchema.index({ status: 1, createdAt: -1 });
rideSchema.index({ cabId: 1, status: 1 });

module.exports = mongoose.model('Ride', rideSchema);

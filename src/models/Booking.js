const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    bookingId: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    rideId: {
      type: String,
      index: true,
    },
    cabId: String,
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
      default: 'small',
    },
    baseFare: Number,
    dynamicPrice: Number,
    estimatedDetour: Number,
    status: {
      type: String,
      enum: ['requested', 'accepted', 'boarded', 'completed', 'cancelled'],
      default: 'requested',
      index: true,
    },
    cancellationReason: String,
    cancelledAt: Date,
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

// Compound index for efficient user and status queries
bookingSchema.index({ userId: 1, status: 1 });
bookingSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    phone: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['passenger', 'driver', 'admin'],
      default: 'passenger',
      index: true,
    },
    currentLocation: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
    },
    pickupLocation: {
      latitude: { type: Number },
      longitude: { type: Number },
      address: String,
    },
    dropoffLocation: {
      latitude: { type: Number },
      longitude: { type: Number },
      address: String,
    },
    preferredLuggageSize: {
      type: String,
      enum: ['small', 'medium', 'large'],
      default: 'small',
    },
    maxDetourTolerance: {
      type: Number,
      default: 5,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    rating: {
      type: Number,
      default: 5.0,
      min: 1,
      max: 5,
    },
    totalRides: {
      type: Number,
      default: 0,
    },
    isOnline: {
      type: Boolean,
      default: false,
      index: true,
    },
    socketId: String,
  },
  {
    timestamps: true,
  }
);

// Compound index for faster user lookups by role and online status
userSchema.index({ role: 1, isOnline: 1 });

module.exports = mongoose.model('User', userSchema);

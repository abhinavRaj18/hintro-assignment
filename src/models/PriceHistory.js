const mongoose = require('mongoose');

const priceHistorySchema = new mongoose.Schema(
  {
    priceId: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    baseFare: {
      type: Number,
      required: true,
    },
    distance: {
      type: Number,
      required: true,
    },
    duration: {
      type: Number,
      required: true,
    },
    surgeMultiplier: {
      type: Number,
      default: 1.0,
    },
    timeMultiplier: {
      type: Number,
      default: 1.0,
    },
    demandMultiplier: {
      type: Number,
      default: 1.0,
    },
    finalPrice: {
      type: Number,
      required: true,
    },
    numberOfPassengers: {
      type: Number,
      default: 1,
    },
    pricePerPassenger: Number,
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('PriceHistory', priceHistorySchema);

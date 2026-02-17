const express = require('express');
const RideController = require('../controllers/RideController');

const router = express.Router();

// Request ride
router.post('/request', RideController.requestRide);

// Booking operations
router.get('/bookings/:bookingId', RideController.getBookingDetails);
router.get('/user/:userId/bookings', RideController.getUserBookings);
router.post('/bookings/:bookingId/cancel', RideController.cancelBooking);

// Ride operations
router.get('/:rideId', RideController.getRideDetails);
router.post('/:rideId/complete', RideController.completeRide);
router.get('/', RideController.getActiveRides);

// Pricing
router.post('/fare-estimate', RideController.calculateFareEstimate);

module.exports = router;

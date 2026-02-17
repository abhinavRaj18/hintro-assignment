const express = require('express');
const UserController = require('../controllers/UserController');

const router = express.Router();

// User registration and profile
router.post('/register', UserController.register);
router.get('/:userId', UserController.getUserProfile);

// Location tracking
router.put('/:userId/location', UserController.updateLocation);

// User status
router.put('/:userId/status', UserController.updateStatus);

// Get drivers and nearby passengers
router.get('/drivers/available', UserController.getAvailableDrivers);
router.get('/passengers/nearby', UserController.getNearbyPassengers);

module.exports = router;

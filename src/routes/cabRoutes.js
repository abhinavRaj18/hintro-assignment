const express = require('express');
const CabController = require('../controllers/CabController');

const router = express.Router();

// Cab registration and details
router.post('/register', CabController.registerCab);
router.get('/:cabId', CabController.getCabDetails);

// Get available cabs
router.get('/', CabController.getAvailableCabs);

// Cab location and status
router.put('/:cabId/location', CabController.updateCabLocation);
router.put('/:cabId/status', CabController.updateCabStatus);
router.put('/:cabId/online', CabController.updateOnlineStatus);

// Cab occupancy
router.get('/:cabId/occupancy', CabController.getCabOccupancy);
router.get('/:cabId/has-capacity', CabController.checkCapacity);

module.exports = router;

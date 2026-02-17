/**
 * CAB CONTROLLER
 * Handles cab-related API endpoints
 */

const CabService = require('../services/CabService');
const ResponseFormatter = require('../utils/responseFormatter');

class CabController {
  /**
   * Register a new cab
   * POST /api/cabs/register
   */
  static async registerCab(req, res) {
    try {
      const {
        driverId,
        registrationNumber,
        model,
        color,
        capacity = 4,
        luggageCapacity = 'large',
        latitude,
        longitude,
      } = req.body;

      if (!driverId || !registrationNumber || !latitude || !longitude) {
        return res.status(400).json(
          ResponseFormatter.error('Missing required fields', 400)
        );
      }

      const cab = await CabService.createCab({
        driverId,
        registrationNumber,
        model,
        color,
        capacity,
        luggageCapacity,
        currentLocation: {
          latitude,
          longitude,
        },
      });

      return res.status(201).json(ResponseFormatter.success(cab, 'Cab registered successfully', 201));
    } catch (error) {
      console.error('Register cab error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Get cab details
   * GET /api/cabs/:cabId
   */
  static async getCabDetails(req, res) {
    try {
      const { cabId } = req.params;

      const cab = await CabService.getCabById(cabId);
      if (!cab) {
        return res.status(404).json(ResponseFormatter.error('Cab not found', 404));
      }

      return res.json(ResponseFormatter.success(cab, 'Cab details retrieved'));
    } catch (error) {
      console.error('Get cab details error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Get available cabs
   * GET /api/cabs/available
   */
  static async getAvailableCabs(req, res) {
    try {
      const { limit = 100 } = req.query;

      const cabs = await CabService.getAvailableCabs(parseInt(limit));

      return res.json(ResponseFormatter.success(cabs, 'Available cabs retrieved'));
    } catch (error) {
      console.error('Get available cabs error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Update cab location
   * PUT /api/cabs/:cabId/location
   */
  static async updateCabLocation(req, res) {
    try {
      const { cabId } = req.params;
      const { latitude, longitude } = req.body;

      if (latitude === undefined || longitude === undefined) {
        return res.status(400).json(
          ResponseFormatter.error('Latitude and longitude are required', 400)
        );
      }

      const cab = await CabService.updateCabLocation(cabId, latitude, longitude);
      if (!cab) {
        return res.status(404).json(ResponseFormatter.error('Cab not found', 404));
      }

      return res.json(ResponseFormatter.success(cab, 'Cab location updated'));
    } catch (error) {
      console.error('Update cab location error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Update cab status
   * PUT /api/cabs/:cabId/status
   */
  static async updateCabStatus(req, res) {
    try {
      const { cabId } = req.params;
      const { status } = req.body;

      if (!['available', 'assigned', 'in-transit', 'offline'].includes(status)) {
        return res.status(400).json(ResponseFormatter.error('Invalid status', 400));
      }

      const cab = await CabService.updateCabStatus(cabId, status);
      if (!cab) {
        return res.status(404).json(ResponseFormatter.error('Cab not found', 404));
      }

      return res.json(ResponseFormatter.success(cab, 'Cab status updated'));
    } catch (error) {
      console.error('Update cab status error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Get cab occupancy
   * GET /api/cabs/:cabId/occupancy
   */
  static async getCabOccupancy(req, res) {
    try {
      const { cabId } = req.params;

      const occupancy = await CabService.getCurrentOccupancy(cabId);

      return res.json(
        ResponseFormatter.success({ occupancy }, 'Cab occupancy retrieved')
      );
    } catch (error) {
      console.error('Get occupancy error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Check cab capacity
   * GET /api/cabs/:cabId/has-capacity
   */
  static async checkCapacity(req, res) {
    try {
      const { cabId } = req.params;

      const hasCapacity = await CabService.hasCapacity(cabId);

      return res.json(
        ResponseFormatter.success({ hasCapacity }, 'Cab capacity checked')
      );
    } catch (error) {
      console.error('Check capacity error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }

  /**
   * Update cab online status
   * PUT /api/cabs/:cabId/online
   */
  static async updateOnlineStatus(req, res) {
    try {
      const { cabId } = req.params;
      const { isOnline } = req.body;

      const cab = await CabService.updateCabOnlineStatus(cabId, isOnline);
      if (!cab) {
        return res.status(404).json(ResponseFormatter.error('Cab not found', 404));
      }

      return res.json(ResponseFormatter.success(cab, 'Cab online status updated'));
    } catch (error) {
      console.error('Update online status error:', error);
      return res.status(500).json(ResponseFormatter.error(error.message, 500, error));
    }
  }
}

module.exports = CabController;

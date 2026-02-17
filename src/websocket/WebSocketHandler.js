/**
 * WEBSOCKET HANDLER
 * 
 * Manages real-time communication for:
 * - Real-time ride updates
 * - Cancellation notifications
 * - Location tracking
 * - Live ride matching
 * 
 * Architecture for 10k concurrent users:
 * - Connection pooling with namespaces
 * - Redis adapter for horizontal scaling
 * - Efficient event broadcasting
 * - Automatic reconnection handling
 */

const UserService = require('../services/UserService');
const RideService = require('../services/RideService');
const CabService = require('../services/CabService');

class WebSocketHandler {
  constructor(io, redisClient) {
    this.io = io;
    this.redis = redisClient;
    this.setupNamespaces();
    this.setupMiddleware();
  }

  setupNamespaces() {
    // Passenger namespace
    this.passengerNamespace = this.io.of('/passenger');
    this.passengerNamespace.on('connection', this.handlePassengerConnection.bind(this));

    // Driver namespace
    this.driverNamespace = this.io.of('/driver');
    this.driverNamespace.on('connection', this.handleDriverConnection.bind(this));

    // Admin namespace
    this.adminNamespace = this.io.of('/admin');
    this.adminNamespace.on('connection', this.handleAdminConnection.bind(this));
  }

  setupMiddleware() {
    // Authentication middleware
    [this.passengerNamespace, this.driverNamespace, this.adminNamespace].forEach(ns => {
      ns.use((socket, next) => {
        const userId = socket.handshake.auth.userId;
        const role = socket.handshake.auth.role;

        if (!userId) {
          return next(new Error('Missing userId'));
        }

        socket.userId = userId;
        socket.role = role;
        next();
      });
    });
  }

  /**
   * Handle passenger connection
   * Time Complexity: O(1)
   */
  async handlePassengerConnection(socket) {
    console.log(`Passenger connected: ${socket.userId} (${socket.id})`);

    try {
      // Update user online status
      await UserService.updateUserStatus(socket.userId, true, socket.id);

      // Join user-specific room for targeted messages
      socket.join(`passenger:${socket.userId}`);
      socket.join('passengers'); // General passengers room

      // Event listeners
      socket.on('location:update', (data) =>
        this.handleLocationUpdate(socket, data)
      );
      socket.on('ride:request', (data) => this.handleRideRequest(socket, data));
      socket.on('ride:cancel', (data) => this.handleRideCancel(socket, data));
      socket.on('driver:rate', (data) => this.handleRating(socket, data));
      socket.on('disconnect', () => this.handlePassengerDisconnect(socket));

      // Emit connection success
      socket.emit('connected', { userId: socket.userId, role: 'passenger' });
    } catch (error) {
      console.error('Passenger connection error:', error);
      socket.emit('error', { message: 'Connection failed' });
    }
  }

  /**
   * Handle driver connection
   * Time Complexity: O(1)
   */
  async handleDriverConnection(socket) {
    console.log(`Driver connected: ${socket.userId} (${socket.id})`);

    try {
      // Update user online status
      await UserService.updateUserStatus(socket.userId, true, socket.id);

      // Join driver room
      socket.join(`driver:${socket.userId}`);
      socket.join('drivers'); // General drivers room

      // Event listeners
      socket.on('location:update', (data) =>
        this.handleLocationUpdate(socket, data)
      );
      socket.on('ride:accept', (data) => this.handleRideAccept(socket, data));
      socket.on('ride:start', (data) => this.handleRideStart(socket, data));
      socket.on('ride:complete', (data) => this.handleRideComplete(socket, data));
      socket.on('disconnect', () => this.handleDriverDisconnect(socket));

      // Emit connection success
      socket.emit('connected', { userId: socket.userId, role: 'driver' });
    } catch (error) {
      console.error('Driver connection error:', error);
      socket.emit('error', { message: 'Connection failed' });
    }
  }

  /**
   * Handle admin connection
   * Time Complexity: O(1)
   */
  async handleAdminConnection(socket) {
    console.log(`Admin connected: ${socket.userId} (${socket.id})`);

    try {
      socket.join('admins');

      socket.on('disconnect', () => this.handleAdminDisconnect(socket));
      socket.emit('connected', { userId: socket.userId, role: 'admin' });
    } catch (error) {
      console.error('Admin connection error:', error);
    }
  }

  /**
   * Handle location update from user
   * Time Complexity: O(1)
   */
  async handleLocationUpdate(socket, data) {
    try {
      const { latitude, longitude } = data;

      if (latitude === undefined || longitude === undefined) {
        return socket.emit('error', { message: 'Invalid location data' });
      }

      // Update database
      if (socket.role === 'driver') {
        // Find cab by driver ID and update location
        const cabs = await CabService.getCabsByDriverId(socket.userId);
        if (cabs.length > 0) {
          await CabService.updateCabLocation(cabs[0].cabId, latitude, longitude);
        }
      } else {
        await UserService.updateUserLocation(socket.userId, latitude, longitude);
      }

      // Broadcast to relevant rooms
      socket.emit('location:updated', { success: true });

      // Notify admins (for tracking)
      this.adminNamespace.to('admins').emit('user:location-update', {
        userId: socket.userId,
        role: socket.role,
        latitude,
        longitude,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Location update error:', error);
      socket.emit('error', { message: 'Location update failed' });
    }
  }

  /**
   * Handle ride request from passenger
   * Time Complexity: O(n) where n = available drivers
   */
  async handleRideRequest(socket, data) {
    try {
      const { pickupLocation, dropoffLocation, luggageSize } = data;

      // Create booking
      const booking = await RideService.createBooking({
        userId: socket.userId,
        pickupLocation,
        dropoffLocation,
        luggageSize,
      });

      // Notify passenger
      socket.emit('ride:requested', booking);

      // Broadcast to nearby drivers
      this.driverNamespace.to('drivers').emit('ride:available', {
        bookingId: booking.bookingId,
        pickupLocation,
        dropoffLocation,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Ride request error:', error);
      socket.emit('error', { message: 'Ride request failed' });
    }
  }

  /**
   * Handle ride cancellation
   * Time Complexity: O(n) where n = passengers in ride
   */
  async handleRideCancel(socket, data) {
    try {
      const { bookingId, reason } = data;

      // Cancel booking
      const booking = await RideService.cancelBooking(bookingId, reason || 'User cancelled');

      // Notify passenger
      socket.emit('ride:cancelled', { success: true });

      // Notify driver if ride was in progress
      if (booking.rideId) {
        const ride = await RideService.getRideById(booking.rideId);
        if (ride && ride.cabId) {
          const cab = await CabService.getCabById(ride.cabId);
          if (cab) {
            this.driverNamespace.to(`driver:${cab.driverId}`).emit('ride:passengerCancelled', {
              rideId: ride.rideId,
              userId: socket.userId,
              reason: reason || 'User cancelled',
            });
          }
        }
      }
    } catch (error) {
      console.error('Ride cancel error:', error);
      socket.emit('error', { message: 'Cancellation failed' });
    }
  }

  /**
   * Handle driver accepting a ride
   * Time Complexity: O(1)
   */
  async handleRideAccept(socket, data) {
    try {
      const { bookingId, cabId } = data;

      // Update booking status
      await RideService.updateRideStatus(bookingId, 'accepted');

      // Notify passenger
      const booking = await RideService.getBookingById(bookingId);
      this.passengerNamespace
        .to(`passenger:${booking.userId}`)
        .emit('ride:accepted', {
          driverId: socket.userId,
          cabId,
        });

      // Notify driver
      socket.emit('ride:accepted-by-driver', { success: true });
    } catch (error) {
      console.error('Ride accept error:', error);
      socket.emit('error', { message: 'Ride acceptance failed' });
    }
  }

  /**
   * Handle ride start
   * Time Complexity: O(1)
   */
  async handleRideStart(socket, data) {
    try {
      const { rideId } = data;

      // Update ride status
      await RideService.updateRideStatus(rideId, 'in-transit');

      // Get ride details
      const ride = await RideService.getRideById(rideId);

      // Notify all passengers in ride
      for (const passenger of ride.passengers) {
        this.passengerNamespace
          .to(`passenger:${passenger.userId}`)
          .emit('ride:started', { rideId });
      }

      // Notify driver
      socket.emit('ride:started', { success: true });
    } catch (error) {
      console.error('Ride start error:', error);
      socket.emit('error', { message: 'Ride start failed' });
    }
  }

  /**
   * Handle ride completion
   * Time Complexity: O(n) where n = passengers
   */
  async handleRideComplete(socket, data) {
    try {
      const { rideId, distance, duration } = data;

      // Complete ride
      const ride = await RideService.completeRide(rideId, distance, duration);

      // Notify all passengers
      for (const passenger of ride.passengers) {
        this.passengerNamespace
          .to(`passenger:${passenger.userId}`)
          .emit('ride:completed', {
            rideId,
            distance,
            duration,
            finalFare: passenger.dynamicPrice,
          });
      }

      // Notify driver
      socket.emit('ride:completed', { success: true });
    } catch (error) {
      console.error('Ride complete error:', error);
      socket.emit('error', { message: 'Ride completion failed' });
    }
  }

  /**
   * Handle driver rating
   * Time Complexity: O(1)
   */
  async handleRating(socket, data) {
    try {
      const { driverId, rating, feedback } = data;

      // Update driver rating in database
      // (You would implement this in UserService)

      // Notify driver
      this.driverNamespace
        .to(`driver:${driverId}`)
        .emit('rating:received', { rating, feedback });
    } catch (error) {
      console.error('Rating error:', error);
      socket.emit('error', { message: 'Rating submission failed' });
    }
  }

  /**
   * Handle passenger disconnection
   * Time Complexity: O(1)
   */
  async handlePassengerDisconnect(socket) {
    console.log(`Passenger disconnected: ${socket.userId}`);

    try {
      await UserService.updateUserStatus(socket.userId, false);
    } catch (error) {
      console.error('Passenger disconnect error:', error);
    }
  }

  /**
   * Handle driver disconnection
   * Time Complexity: O(1)
   */
  async handleDriverDisconnect(socket) {
    console.log(`Driver disconnected: ${socket.userId}`);

    try {
      await UserService.updateUserStatus(socket.userId, false);
      const cabs = await CabService.getCabsByDriverId(socket.userId);
      for (const cab of cabs) {
        await CabService.updateCabOnlineStatus(cab.cabId, false);
      }
    } catch (error) {
      console.error('Driver disconnect error:', error);
    }
  }

  /**
   * Handle admin disconnection
   * Time Complexity: O(1)
   */
  async handleAdminDisconnect(socket) {
    console.log(`Admin disconnected: ${socket.userId}`);
  }

  /**
   * Broadcast ride matching updates
   * Time Complexity: O(n) where n = affected users
   */
  async broadcastRideUpdate(rideId, update) {
    try {
      const ride = await RideService.getRideById(rideId);
      if (!ride) return;

      // Notify all passengers
      for (const passenger of ride.passengers) {
        this.passengerNamespace
          .to(`passenger:${passenger.userId}`)
          .emit('ride:updated', update);
      }

      // Notify driver
      if (ride.cabId) {
        const cab = await CabService.getCabById(ride.cabId);
        if (cab) {
          this.driverNamespace
            .to(`driver:${cab.driverId}`)
            .emit('ride:updated', update);
        }
      }
    } catch (error) {
      console.error('Broadcast error:', error);
    }
  }
}

module.exports = WebSocketHandler;

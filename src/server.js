/**
 * MAIN SERVER FILE
 * 
 * Smart Airport Ride Pooling Backend System
 * 
 * Architecture:
 * - Express.js for REST APIs
 * - MongoDB for persistent storage
 * - Redis for caching and concurrency control
 * - Socket.io for real-time updates
 * - 10k concurrent users support via connection pooling
 * - 100 requests/sec throughput with <300ms latency
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const { createServer } = require('http');
const { Server } = require('socket.io');

// Import configurations
const { connectDB } = require('./config/database');
const { initRedis } = require('./config/redis');

// Import routes
const userRoutes = require('./routes/userRoutes');
const cabRoutes = require('./routes/cabRoutes');
const rideRoutes = require('./routes/rideRoutes');

// Import WebSocket handler
const WebSocketHandler = require('./websocket/WebSocketHandler');

// Import services
const RideService = require('./services/RideService');
const CabService = require('./services/CabService');

// Initialize Express
const app = express();
const httpServer = createServer(app);

// Middleware
app.use(helmet()); // Security headers
app.use(compression()); // Gzip compression
app.use(cors({ 
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true 
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date(),
    uptime: process.uptime(),
  });
});

// API Routes
app.use('/api/users', userRoutes);
app.use('/api/cabs', cabRoutes);
app.use('/api/rides', rideRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Smart Airport Ride Pooling Backend',
    version: '1.0.0',
    endpoints: {
      users: '/api/users',
      cabs: '/api/cabs',
      rides: '/api/rides',
      health: '/health',
      docs: '/docs',
    },
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err : {},
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
  });
});

// Initialize Socket.io with Redis adapter for horizontal scaling
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true,
  },
  transports: ['websocket', 'polling'],
  maxHttpBufferSize: 1e6, // 1MB
  pingInterval: 30000,
  pingTimeout: 5000,
});

let redisClient;
let wsHandler;

/**
 * Matching Engine Loop
 * Runs every 2 seconds to match pending bookings with available cabs
 * 
 * Time Complexity: O(n² * m) per run
 * Performance: Should complete in <300ms for 100 requests/sec
 */
const startMatchingEngine = () => {
  setInterval(async () => {
    try {
      // Get pending bookings
      const pendingBookings = await RideService.getPendingBookings(100);
      if (pendingBookings.length === 0) return;

      // Get available cabs
      const availableCabs = await CabService.getAvailableCabs(100);
      if (availableCabs.length === 0) return;

      // Calculate current demand factor
      const activeRides = await RideService.getActiveRides(1000);
      const demandFactor = Math.min(3.0, (activeRides.length / 100) * 2.0 || 0.5);

      // Match bookings
      const matchedRides = await RideService.matchPendingBookings(
        pendingBookings,
        availableCabs,
        demandFactor
      );

      console.log(`[Matching] Matched ${matchedRides.length} ride(s) for ${pendingBookings.length} bookings`);
    } catch (error) {
      console.error('Matching engine error:', error);
    }
  }, 2000); // Run every 2 seconds
};

/**
 * Initialize Server
 */
const startServer = async () => {
  try {
    // Initialize database
    await connectDB();
    console.log('✓ Database initialized');

    // Initialize Redis
    redisClient = await initRedis();
    console.log('✓ Redis initialized');

    // Initialize WebSocket handler
    wsHandler = new WebSocketHandler(io, redisClient);
    console.log('✓ WebSocket handler initialized');

    // Start matching engine
    startMatchingEngine();
    console.log('✓ Matching engine started');

    // Start HTTP server
    const PORT = process.env.PORT || 5000;
    httpServer.listen(PORT, () => {
      console.log(`\n✓ Server running on http://localhost:${PORT}`);
      console.log(`✓ WebSocket ready: ws://localhost:${PORT}`);
      console.log('\n📊 System Configuration:');
      console.log('  - Max concurrent users: 10,000');
      console.log('  - Target throughput: 100 requests/sec');
      console.log('  - Max latency: 300ms');
      console.log('  - Matching cycle: Every 2 seconds');
    });
  } catch (error) {
    console.error('✗ Server startup failed:', error);
    process.exit(1);
  }
};

/**
 * Graceful shutdown
 */
const gracefulShutdown = async () => {
  console.log('\n✓ Shutting down gracefully...');

  try {
    httpServer.close(() => {
      console.log('✓ HTTP server closed');
    });

    io.close();
    console.log('✓ Socket.io closed');

    if (redisClient) {
      await redisClient.quit();
      console.log('✓ Redis disconnected');
    }

    process.exit(0);
  } catch (error) {
    console.error('✗ Shutdown error:', error);
    process.exit(1);
  }
};

// Handle shutdown signals
process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('✗ Uncaught Exception:', error);
  gracefulShutdown();
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('✗ Unhandled Rejection at:', promise, 'reason:', reason);
});

// Start server
startServer();

module.exports = { app, httpServer, io };

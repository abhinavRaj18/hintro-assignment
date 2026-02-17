/**
 * DATABASE SEEDING SCRIPT
 * Populates database with sample data for testing
 */

require('dotenv').config();
const mongoose = require('mongoose');

const User = require('../src/models/User');
const Cab = require('../src/models/Cab');
const IDGenerator = require('../src/utils/idGenerator');
const { connectDB, disconnectDB } = require('../src/config/database');

// Faker utility functions (no external dependency)
const generateName = () => {
  const firstNames = ['Raj', 'Priya', 'Amit', 'Simran', 'Vikram', 'Neha', 'Arjun', 'Divya', 'Rohan', 'Ananya'];
  const lastNames = ['Singh', 'Patel', 'Sharma', 'Kumar', 'Gupta', 'Reddy', 'Verma', 'Iyer'];
  return `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;
};

const generateEmail = () => `user${Math.floor(Math.random() * 100000)}@example.com`;

const generatePhone = () => `91${Math.floor(Math.random() * 9000000000 + 1000000000)}`;

// Airport coordinates (Indira Gandhi International Airport, Delhi)
const AIRPORT_LAT = 28.5562;
const AIRPORT_LON = 77.1000;

// Generate random coordinates within 5km of airport
function getRandomCoordinates() {
  const latOffset = (Math.random() - 0.5) * 0.05; // ~2.5km
  const lonOffset = (Math.random() - 0.5) * 0.05; // ~2.5km

  return {
    latitude: AIRPORT_LAT + latOffset,
    longitude: AIRPORT_LON + lonOffset,
  };
}

async function seedDatabase() {
  try {
    await connectDB();
    console.log('📝 Starting database seeding...\n');

    // Clear existing data
    await User.deleteMany({});
    await Cab.deleteMany({});
    console.log('✓ Cleared existing data\n');

    // Create passengers
    console.log('👥 Creating passengers...');
    const passengers = [];
    for (let i = 0; i < 100; i++) {
      const location = getRandomCoordinates();
      const passenger = new User({
        userId: IDGenerator.generateUserId(),
        name: generateName(),
        email: generateEmail(),
        phone: generatePhone(),
        role: 'passenger',
        currentLocation: location,
        pickupLocation: location,
        dropoffLocation: getRandomCoordinates(),
        preferredLuggageSize: ['small', 'medium', 'large'][Math.floor(Math.random() * 3)],
        maxDetourTolerance: Math.floor(Math.random() * 10) + 5,
        isActive: true,
        isOnline: Math.random() > 0.5,
        rating: (Math.random() * 2 + 3).toFixed(1),
      });
      passengers.push(passenger);
    }
    await User.insertMany(passengers);
    console.log(`✓ Created ${passengers.length} passengers\n`);

    // Create drivers
    console.log('🚗 Creating drivers...');
    const drivers = [];
    for (let i = 0; i < 50; i++) {
      const driver = new User({
        userId: IDGenerator.generateUserId(),
        name: generateName(),
        email: generateEmail(),
        phone: generatePhone(),
        role: 'driver',
        currentLocation: getRandomCoordinates(),
        isActive: true,
        isOnline: Math.random() > 0.3,
        rating: (Math.random() * 2 + 3.5).toFixed(1),
      });
      drivers.push(driver);
    }
    await User.insertMany(drivers);
    console.log(`Created ${drivers.length} drivers\n`);

    // Create cabs
    console.log('Creating cabs...');
    const cabs = [];
    const models = ['Maruti Swift', 'Hyundai i20', 'Tata Tiago', 'Mahindra XUV300'];
    const colors = ['White', 'Black', 'Silver', 'Blue', 'Red'];

    for (let i = 0; i < 50; i++) {
      const driver = drivers[i];
      const cab = new Cab({
        cabId: IDGenerator.generateCabId(),
        driverId: driver.userId,
        registrationNumber: `DL${String(i).padStart(2, '0')}${String(Math.floor(Math.random() * 9999)).padStart(4, '0')}`,
        model: models[Math.floor(Math.random() * models.length)],
        color: colors[Math.floor(Math.random() * colors.length)],
        capacity: Math.floor(Math.random() * 3) + 4, // 4-6 capacity
        luggageCapacity: ['medium', 'large'][Math.floor(Math.random() * 2)],
        currentLocation: driver.currentLocation,
        status: 'available',
        isOnline: driver.isOnline,
        rating: (Math.random() * 2 + 3.5).toFixed(1),
      });
      cabs.push(cab);
    }
    await Cab.insertMany(cabs);
    console.log(`Created ${cabs.length} cabs\n`);

    // Print statistics
    console.log('📊 Database Seeding Complete!');
    console.log('=====================================');
    console.log(`Total Passengers: ${passengers.length}`);
    console.log(`Total Drivers: ${drivers.length}`);
    console.log(`Total Cabs: ${cabs.length}`);
    console.log('=====================================\n');

    // Sample data for testing
    console.log('Sample Test Data:');
    console.log('-------------------');
    console.log('First Passenger:');
    console.log(`  - userId: ${passengers[0].userId}`);
    console.log(`  - email: ${passengers[0].email}`);
    console.log(`  - location: ${passengers[0].currentLocation.latitude.toFixed(4)}, ${passengers[0].currentLocation.longitude.toFixed(4)}`);
    console.log('\nFirst Driver:');
    console.log(`  - userId: ${drivers[0].userId}`);
    console.log(`  - email: ${drivers[0].email}`);
    console.log('\nFirst Cab:');
    console.log(`  - cabId: ${cabs[0].cabId}`);
    console.log(`  - registration: ${cabs[0].registrationNumber}`);
    console.log(`  - capacity: ${cabs[0].capacity}`);
    console.log('\n');

    await disconnectDB();
  } catch (error) {
    console.error('✗ Seeding error:', error);
    process.exit(1);
  }
}

// Check if faker is available, install if needed
seedDatabase();

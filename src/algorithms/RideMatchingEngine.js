/**
 * RIDE MATCHING ALGORITHM
 * 
 * Problem: Match passengers into shared cabs optimizing for:
 * 1. Minimal total travel deviation
 * 2. Seat and luggage constraints
 * 3. No passenger exceeds detour tolerance
 * 4. Minimize cost per passenger
 * 
 * Approach: Greedy Graph-based Matching with Dynamic Programming
 * 
 * Time Complexity: O(n² * m) where n = passengers, m = available cabs
 * Space Complexity: O(n * m)
 */

const { haversineDistance, calculateDetour } = require('../utils/geolocation');

class RideMatchingEngine {
  /**
   * Calculate optimal ride groups
   * 
   * Algorithm Steps:
   * 1. Filter available cabs by location proximity (within 2km radius)
   * 2. For each cab, generate possible passenger combinations
   * 3. Calculate deviation score for each combination
   * 4. Use greedy selection to pick best matching
   * 5. Validate constraints (luggage, seats, detour tolerance)
   * 
   * @param {Array} passengers - Array of passenger booking requests
   * @param {Array} availableCabs - Array of available cabs with drivers
   * @returns {Array} Array of ride groups with cab assignments
   */
  static matchPassengersToRides(passengers, availableCabs) {
    const rides = [];
    const matchedPassengers = new Set();
    
    // Sort passengers by request time (FIFO fairness)
    const sortedPassengers = [...passengers].sort((a, b) => 
      new Date(a.createdAt) - new Date(b.createdAt)
    );

    // Greedy matching: try to assign each passenger
    for (const passenger of sortedPassengers) {
      if (matchedPassengers.has(passenger.userId)) continue;

      // Find nearby cabs (within 2km)
      const nearbyCabs = this.filterCabsByProximity(
        passenger.pickupLocation,
        availableCabs,
        2
      );

      if (nearbyCabs.length === 0) continue;

      // Find best cab for this passenger
      const bestMatch = this.findBestCabMatch(
        passenger,
        nearbyCabs,
        rides,
        matchedPassengers
      );

      if (bestMatch) {
        rides.push(bestMatch.ride);
        matchedPassengers.add(passenger.userId);
        
        // Add to existing ride if applicable
        if (bestMatch.rideIndex !== -1) {
          rides[bestMatch.rideIndex].passengers.push({
            userId: passenger.userId,
            pickupLocation: passenger.pickupLocation,
            dropoffLocation: passenger.dropoffLocation,
            luggageSize: passenger.luggageSize,
            estimatedDetour: bestMatch.detour,
            status: 'requested',
          });
        }
      }
    }

    return rides;
  }

  /**
   * Filter cabs by proximity to pickup location
   * Time Complexity: O(n) where n = number of cabs
   */
  static filterCabsByProximity(pickupLocation, availableCabs, radiusKm) {
    return availableCabs.filter(cab => {
      const distance = haversineDistance(
        pickupLocation.latitude,
        pickupLocation.longitude,
        cab.currentLocation.latitude,
        cab.currentLocation.longitude
      );
      return distance <= radiusKm;
    });
  }

  /**
   * Find best cab for a passenger considering:
   * 1. Existing ride deviations
   * 2. Seat availability
   * 3. Luggage capacity
   * 4. Detour tolerance
   * 5. Cost optimization
   * 
   * Time Complexity: O(n * m) where n = cabs, m = passengers per cab
   */
  static findBestCabMatch(passenger, nearbyCabs, existingRides, matchedPassengers) {
    let bestCab = null;
    let bestDeviationScore = Infinity;
    let bestRideIndex = -1;
    let bestDetour = 0;

    for (const cab of nearbyCabs) {
      // Find ride for this cab (if exists)
      let rideIndex = existingRides.findIndex(r => r.cabId === cab.cabId);
      let ride = rideIndex !== -1 ? existingRides[rideIndex] : null;

      // Check if cab has space
      const currentPassengerCount = ride ? ride.passengers.length : 0;
      if (currentPassengerCount >= cab.capacity) continue;

      // Check luggage compatibility
      if (!this.canAccommodateLuggage(cab, passenger.luggageSize, ride)) continue;

      // Calculate detour for this passenger
      const detour = ride 
        ? this.calculateAddedDetour(passenger, ride)
        : 0;

      // Check detour tolerance
      if (detour > passenger.maxDetourTolerance) continue;

      // Check if adding this passenger maintains acceptable deviations for all
      if (ride && !this.validateDeviationConstraints(passenger, ride)) continue;

      // Calculate overall deviation score
      const deviationScore = this.calculateDeviationScore(detour, currentPassengerCount);

      if (deviationScore < bestDeviationScore) {
        bestCab = cab;
        bestDeviationScore = deviationScore;
        bestRideIndex = rideIndex;
        bestDetour = detour;
      }
    }

    if (bestCab) {
      const ride = bestRideIndex !== -1 
        ? existingRides[bestRideIndex]
        : {
            rideId: `RIDE_${Date.now()}_${Math.random()}`,
            cabId: bestCab.cabId,
            passengers: [
              {
                userId: passenger.userId,
                pickupLocation: passenger.pickupLocation,
                dropoffLocation: passenger.dropoffLocation,
                luggageSize: passenger.luggageSize,
                estimatedDetour: 0,
                status: 'requested',
              },
            ],
            status: 'pooling',
          };

      return {
        ride,
        rideIndex: bestRideIndex,
        cab: bestCab,
        detour: bestDetour,
      };
    }

    return null;
  }

  /**
   * Validate that adding this passenger doesn't violate detour constraints
   * for existing passengers in the ride
   */
  static validateDeviationConstraints(newPassenger, ride) {
    for (const passenger of ride.passengers) {
      const additionalDetour = this.calculateAddedDetour(newPassenger, ride);
      if (additionalDetour > passenger.maxDetourTolerance || additionalDetour > newPassenger.maxDetourTolerance) {
        return false;
      }
    }
    return true;
  }

  /**
   * Check if cab can accommodate luggage
   */
  static canAccommodateLuggage(cab, luggageSize, ride) {
    const luggageLevels = { small: 1, medium: 2, large: 3 };
    const currentLoad = ride
      ? ride.passengers.reduce((sum, p) => sum + (luggageLevels[p.luggageSize] || 1), 0)
      : 0;
    
    const cabCapacityMap = { small: 2, medium: 5, large: 10 };
    const cabLimit = cabCapacityMap[cab.luggageCapacity];
    
    return currentLoad + (luggageLevels[luggageSize] || 1) <= cabLimit;
  }

  /**
   * Calculate detour added if this passenger is added to existing ride
   */
  static calculateAddedDetour(passenger, ride) {
    if (ride.passengers.length === 0) return 0;

    // Estimate route with new passenger
    let totalDistance = 0;
    
    // Current route distance
    totalDistance = this.estimateRouteDistance(ride.passengers);
    
    // Add new passenger to route
    const newRouteDistance = this.estimateRouteDistance([
      ...ride.passengers,
      { pickupLocation: passenger.pickupLocation, dropoffLocation: passenger.dropoffLocation },
    ]);

    const directDistance = haversineDistance(
      passenger.pickupLocation.latitude,
      passenger.pickupLocation.longitude,
      passenger.dropoffLocation.latitude,
      passenger.dropoffLocation.longitude
    );

    const detour = ((newRouteDistance - totalDistance - directDistance) / directDistance) * 100;
    return Math.max(0, detour);
  }

  /**
   * Estimate total route distance using nearest neighbor heuristic
   */
  static estimateRouteDistance(passengers) {
    if (passengers.length === 0) return 0;
    if (passengers.length === 1) {
      return haversineDistance(
        passengers[0].pickupLocation.latitude,
        passengers[0].pickupLocation.longitude,
        passengers[0].dropoffLocation.latitude,
        passengers[0].dropoffLocation.longitude
      );
    }

    let totalDistance = 0;
    const locations = [];

    for (const p of passengers) {
      locations.push(p.pickupLocation);
      locations.push(p.dropoffLocation);
    }

    // Nearest neighbor TSP approximation
    const visited = new Array(locations.length).fill(false);
    let current = 0;
    visited[0] = true;

    for (let i = 1; i < locations.length; i++) {
      let nearest = -1;
      let minDist = Infinity;

      for (let j = 0; j < locations.length; j++) {
        if (!visited[j]) {
          const dist = haversineDistance(
            locations[current].latitude,
            locations[current].longitude,
            locations[j].latitude,
            locations[j].longitude
          );

          if (dist < minDist) {
            minDist = dist;
            nearest = j;
          }
        }
      }

      totalDistance += minDist;
      visited[nearest] = true;
      current = nearest;
    }

    return totalDistance;
  }

  /**
   * Deviation score calculation: Lower is better
   * Factors: detour percentage, number of passengers (grouping benefit)
   */
  static calculateDeviationScore(detour, passengerCount) {
    // Weighted score: detour is penalized, but more passengers gets discount
    const deviationPenalty = detour;
    const groupingBonus = (passengerCount - 1) * 2; // Reward for grouping

    return Math.max(0, deviationPenalty - groupingBonus);
  }
}

module.exports = RideMatchingEngine;

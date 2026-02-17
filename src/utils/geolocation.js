/**
 * GEOLOCATION UTILITIES
 * 
 * Uses Haversine formula for accurate distance calculation between two coordinates
 * on a sphere (Earth)
 * 
 * Time Complexity: O(1)
 */

/**
 * Calculate distance between two coordinates using Haversine formula
 * 
 * Formula:
 * a = sin²(Δlat/2) + cos(lat1) * cos(lat2) * sin²(Δlon/2)
 * c = 2 * atan2(√a, √(1−a))
 * d = R * c
 * 
 * @param {number} lat1 - Latitude of point 1
 * @param {number} lon1 - Longitude of point 1
 * @param {number} lat2 - Latitude of point 2
 * @param {number} lon2 - Longitude of point 2
 * @returns {number} Distance in kilometers
 */
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return distance;
}

/**
 * Convert degrees to radians
 */
function toRad(degree) {
  return (degree * Math.PI) / 180;
}

/**
 * Calculate detour percentage
 * 
 * @param {number} directDistance - Direct distance from pickup to dropoff
 * @param {number} actualDistance - Actual travel distance
 * @returns {number} Detour percentage
 */
function calculateDetour(directDistance, actualDistance) {
  if (directDistance === 0) return 0;
  return ((actualDistance - directDistance) / directDistance) * 100;
}

/**
 * Check if two locations are within radius
 */
function isWithinRadius(lat1, lon1, lat2, lon2, radiusKm) {
  return haversineDistance(lat1, lon1, lat2, lon2) <= radiusKm;
}

/**
 * Get bounding box for location (for spatial queries)
 * Approximation: 1 degree ≈ 111 km
 */
function getBoundingBox(latitude, longitude, radiusKm) {
  const latChange = radiusKm / 111;
  const lonChange = radiusKm / (111 * Math.cos(toRad(latitude)));

  return {
    minLat: latitude - latChange,
    maxLat: latitude + latChange,
    minLon: longitude - lonChange,
    maxLon: longitude + lonChange,
  };
}

module.exports = {
  haversineDistance,
  toRad,
  calculateDetour,
  isWithinRadius,
  getBoundingBox,
};

# API Documentation

## Base URL
```
Development: http://localhost:5000
Production: https://api.ridePooling.com
```

## Authentication
All endpoints use JWT Bearer tokens in the Authorization header.

```
Authorization: Bearer <token>
```

## Response Format

### Success Response (2xx)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Operation completed successfully",
  "data": { ... },
  "timestamp": "2024-02-18T10:30:00Z"
}
```

### Error Response (4xx, 5xx)
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Error description",
  "error": "Detailed error information",
  "timestamp": "2024-02-18T10:30:00Z"
}
```

---

## Endpoints

### USER ENDPOINTS

#### POST /api/users/register
Register a new user (passenger or driver)

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "919876543210",
  "role": "passenger",
  "pickupLocation": {
    "latitude": 28.5562,
    "longitude": 77.1000,
    "address": "Terminal 1, IGI Airport"
  },
  "dropoffLocation": {
    "latitude": 28.6100,
    "longitude": 77.1200,
    "address": "Connaught Place"
  }
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "userId": "USER_1708123456_a1b2c3d4",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "passenger",
    "isOnline": false,
    "rating": 5.0,
    "totalRides": 0
  }
}
```

---

#### GET /api/users/:userId
Get user profile

**Query Parameters:** None

**Response (200):**
```json
{
  "success": true,
  "message": "User profile retrieved",
  "data": {
    "userId": "USER_...",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "919876543210",
    "role": "passenger",
    "currentLocation": {
      "latitude": 28.5562,
      "longitude": 77.1000
    },
    "isOnline": true,
    "rating": 4.8,
    "totalRides": 12
  }
}
```

---

#### PUT /api/users/:userId/location
Update user's current location

**Request Body:**
```json
{
  "latitude": 28.5600,
  "longitude": 77.1050
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Location updated"
}
```

---

#### PUT /api/users/:userId/status
Update user online status

**Request Body:**
```json
{
  "isOnline": true,
  "socketId": "socket_abc123xyz"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Status updated"
}
```

---

#### GET /api/users/drivers/available
Get list of available drivers

**Query Parameters:**
- `limit`: Maximum results (default: 100)

**Response (200):**
```json
{
  "success": true,
  "message": "Available drivers retrieved",
  "data": [
    {
      "userId": "USER_...",
      "name": "Driver Name",
      "currentLocation": { ... },
      "rating": 4.9,
      "totalRides": 245,
      "isOnline": true
    },
    ...
  ]
}
```

---

#### GET /api/users/passengers/nearby
Get nearby passengers

**Query Parameters:**
- `latitude`: User latitude (required)
- `longitude`: User longitude (required)
- `radius`: Search radius in km (default: 2)

**Response (200):**
```json
{
  "success": true,
  "message": "Nearby passengers retrieved",
  "data": [...]
}
```

---

### CAB ENDPOINTS

#### POST /api/cabs/register
Register a new cab

**Request Body:**
```json
{
  "driverId": "USER_...",
  "registrationNumber": "DL0123456789",
  "model": "Maruti Swift",
  "color": "White",
  "capacity": 4,
  "luggageCapacity": "large",
  "latitude": 28.5562,
  "longitude": 77.1000
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Cab registered successfully",
  "data": {
    "cabId": "CAB_1708123456_a1b2c3d4",
    "driverId": "USER_...",
    "registrationNumber": "DL0123456789",
    "model": "Maruti Swift",
    "capacity": 4,
    "status": "available"
  }
}
```

---

#### GET /api/cabs/:cabId
Get cab details

**Response (200):**
```json
{
  "success": true,
  "message": "Cab details retrieved",
  "data": {
    "cabId": "CAB_...",
    "driverId": "USER_...",
    "registrationNumber": "DL0123456789",
    "model": "Maruti Swift",
    "capacity": 4,
    "currentLocation": { ... },
    "status": "available",
    "currentPassengers": [],
    "rating": 4.7,
    "isOnline": true
  }
}
```

---

#### GET /api/cabs?limit=50
Get available cabs

**Query Parameters:**
- `limit`: Maximum results (default: 100)

**Response (200):**
```json
{
  "success": true,
  "message": "Available cabs retrieved",
  "data": [...]
}
```

---

#### PUT /api/cabs/:cabId/location
Update cab location

**Request Body:**
```json
{
  "latitude": 28.5600,
  "longitude": 77.1050
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Cab location updated"
}
```

---

#### PUT /api/cabs/:cabId/status
Update cab status

**Request Body:**
```json
{
  "status": "available"
}
```

**Status Options:** `available`, `assigned`, `in-transit`, `offline`

**Response (200):**
```json
{
  "success": true,
  "message": "Cab status updated"
}
```

---

#### GET /api/cabs/:cabId/occupancy
Get cab current occupancy

**Response (200):**
```json
{
  "success": true,
  "message": "Cab occupancy retrieved",
  "data": {
    "occupancy": 3
  }
}
```

---

#### GET /api/cabs/:cabId/has-capacity
Check if cab has available seats

**Response (200):**
```json
{
  "success": true,
  "message": "Cab capacity checked",
  "data": {
    "hasCapacity": true
  }
}
```

---

### RIDE ENDPOINTS

#### POST /api/rides/request
Request a ride

**Request Body:**
```json
{
  "userId": "USER_...",
  "pickupLocation": {
    "latitude": 28.5562,
    "longitude": 77.1000,
    "address": "Terminal 1"
  },
  "dropoffLocation": {
    "latitude": 28.6100,
    "longitude": 77.1200,
    "address": "Connaught Place"
  },
  "luggageSize": "small"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Ride requested successfully",
  "data": {
    "bookingId": "BOOK_1708123456_a1b2c3d4",
    "userId": "USER_...",
    "status": "requested",
    "pickupLocation": { ... },
    "dropoffLocation": { ... },
    "luggageSize": "small",
    "createdAt": "2024-02-18T10:30:00Z"
  }
}
```

---

#### GET /api/rides/bookings/:bookingId
Get booking details

**Response (200):**
```json
{
  "success": true,
  "message": "Booking retrieved",
  "data": {
    "bookingId": "BOOK_...",
    "userId": "USER_...",
    "rideId": "RIDE_...",
    "status": "accepted",
    "dynamicPrice": 185,
    "createdAt": "2024-02-18T10:30:00Z"
  }
}
```

---

#### GET /api/rides/user/:userId/bookings
Get user's ride bookings

**Query Parameters:**
- `status`: Filter by status (optional: requested, accepted, completed, cancelled)
- `limit`: Maximum results (default: 10)

**Response (200):**
```json
{
  "success": true,
  "message": "User bookings retrieved",
  "data": [...]
}
```

---

#### POST /api/rides/bookings/:bookingId/cancel
Cancel a booking

**Request Body:**
```json
{
  "reason": "Driver taking too long"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Booking cancelled",
  "data": { ... }
}
```

---

#### GET /api/rides/:rideId
Get ride details

**Response (200):**
```json
{
  "success": true,
  "message": "Ride details retrieved",
  "data": {
    "rideId": "RIDE_...",
    "cabId": "CAB_...",
    "passengers": [
      {
        "userId": "USER_...",
        "status": "boarded",
        "dynamicPrice": 168
      },
      ...
    ],
    "status": "in-transit",
    "totalDistance": 12.5,
    "totalFare": 336
  }
}
```

---

#### POST /api/rides/:rideId/complete
Complete a ride

**Request Body:**
```json
{
  "distance": 12.5,
  "duration": 18
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Ride completed"
}
```

---

#### GET /api/rides?limit=100
Get active rides

**Query Parameters:**
- `limit`: Maximum results (default: 100)

**Response (200):**
```json
{
  "success": true,
  "message": "Active rides retrieved",
  "data": [...]
}
```

---

#### POST /api/rides/fare-estimate
Calculate fare estimate

**Request Body:**
```json
{
  "distance": 5,
  "duration": 15,
  "numberOfPassengers": 2,
  "demandFactor": 1.2
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Fare estimate calculated",
  "data": {
    "baseFare": 50,
    "distance": 5,
    "duration": 15,
    "distanceCost": 75,
    "timeCost": 15,
    "surgeMultiplier": 1.17,
    "timeMultiplier": 1.0,
    "groupingDiscount": 0.9,
    "finalPrice": 168,
    "pricePerPassenger": 84,
    "breakdown": {
      "base": 50,
      "distance": 75,
      "time": 15,
      "surge": 10,
      "discount": 18
    }
  }
}
```

---

## HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK - Request successful |
| 201 | Created - Resource created successfully |
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Missing/invalid authentication |
| 403 | Forbidden - User doesn't have access |
| 404 | Not Found - Resource not found |
| 409 | Conflict - Resource already exists |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error - Server error |
| 503 | Service Unavailable - Server maintenance |

---

## Rate Limiting

Rate limits apply per user: **100 requests per 60 seconds**

When limit exceeded, response includes:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1708123860
```

---

## Pagination

Endpoints that return lists support pagination:

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10, max: 100)

**Response includes:**
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 245,
    "pages": 25
  }
}
```

---

## Error Examples

### Validation Error (400)
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Invalid pickup location",
  "error": "Latitude and longitude are required"
}
```

### Not Found (404)
```json
{
  "success": false,
  "statusCode": 404,
  "message": "Booking not found"
}
```

### Rate Limited (429)
```json
{
  "success": false,
  "statusCode": 429,
  "message": "Rate limit exceeded"
}
```

### Server Error (500)
```json
{
  "success": false,
  "statusCode": 500,
  "message": "Internal server error"
}
```

---

## WebSocket API Documentation

See [WebSocket Events](./docs/WEBSOCKET_API.md) for real-time communication details.

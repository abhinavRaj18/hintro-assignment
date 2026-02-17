# Low-Level Design (LLD) & Patterns Documentation

## Class Diagrams

### 1. User & Auth Domain

```
┌─────────────────────────────────────┐
│           User Class                │
├─────────────────────────────────────┤
│ - userId: String                    │
│ - name: String                      │
│ - email: String (unique)            │
│ - phone: String                     │
│ - role: Enum[passenger,driver,admin]│
│ - currentLocation: Location         │
│ - pickupLocation: Location          │
│ - dropoffLocation: Location         │
│ - isOnline: Boolean                 │
│ - rating: Number (1-5)              │
│ - totalRides: Number                │
├─────────────────────────────────────┤
│ + getUserById(id): User             │
│ + updateLocation(lat,lon): void     │
│ + updateStatus(online): void        │
│ + getRating(): Number               │
└─────────────────────────────────────┘
         △
         │ implements
         │
    ┌────┴────┐
    │          │
    ▼          ▼
┌────────┐  ┌────────┐
│ Driver │  │Passenger│
├────────┤  ├─────────┤
│- cabs[]│  │- detour-│
│        │  │  Tol    │
└────────┘  └─────────┘
```

### 2. Ride & Booking Domain

```
┌──────────────────────────────┐         ┌──────────────────────────────┐
│      Ride Class              │         │    Booking Class             │
├──────────────────────────────┤         ├──────────────────────────────┤
│ - rideId: String             │         │ - bookingId: String          │
│ - cabId: String              │         │ - userId: String             │
│ - passengers: Passenger[]    │         │ - rideId: String (FK)        │
│ - status: Enum               │         │ - pickupLocation: Location   │
│ - totalDistance: Number      │         │ - dropoffLocation: Location  │
│ - totalFare: Number          │         │ - status: Enum               │
│ - deviationPercentage: Number│         │ - baseFare: Number           │
├──────────────────────────────┤         │ - dynamicPrice: Number       │
│ + assignCab(cabId): void     │         ├──────────────────────────────┤
│ + addPassenger(p): void      │         │ + cancel(): void             │
│ + completeRide(): void       │         │ + calculatePrice(): Number   │
│ + calculateRoute(): Route    │         │ + getRide(): Ride            │
│ + getMetrics(): Metrics      │         └──────────────────────────────┘
└──────────────────────────────┘
         △
         │ composed of
         │
    ┌────┴────────────────┐
    │                     │
    ▼                     ▼
┌──────────┐      ┌───────────────────┐
│ Passenger│      │  Location Class   │
├──────────┤      ├───────────────────┤
│- userId  │      │ - latitude: Num   │
│- detour  │      │ - longitude: Num  │
│- luggages│      │ - address: String │
└──────────┘      └───────────────────┘
```

### 3. Cab & Fleet Domain

```
┌─────────────────────────────────┐
│         Cab Class               │
├─────────────────────────────────┤
│ - cabId: String                 │
│ - driverId: String (FK)         │
│ - registrationNumber: String    │
│ - model: String                 │
│ - color: String                 │
│ - capacity: Number (2-8)        │
│ - luggageCapacity: Enum         │
│ - currentLocation: Location     │
│ - status: Enum                  │
│ - currentPassengers: Passenger[]│
│ - rating: Number                │
│ - isOnline: Boolean             │
├─────────────────────────────────┤
│ + updateLocation(loc): void     │
│ + updateStatus(status): void    │
│ + addPassenger(p): void         │
│ + removePassenger(id): void     │
│ + hasCapacity(): Boolean        │
│ + getLuggageSpace(): Number     │
└─────────────────────────────────┘
```

### 4. Algorithm Domain

```
┌──────────────────────────────────────┐
│  RideMatchingEngine (Static)         │
├──────────────────────────────────────┤
│ + matchPassengersToRides(p[], c[]): Ride[]
│ + findBestCabMatch(p, c[]): CabMatch
│ + filterCabsByProximity(loc, c[]): Cab[]
│ + calculateAddedDetour(p, r): Number
│ + validateDeviationConstraints(p, r): Boolean
│ + canAccommodateLuggage(c, s, r): Boolean
│ + estimateRouteDistance(p[]): Number
│ + calculateDeviationScore(d, pCount): Number
└──────────────────────────────────────┘
         Uses
         │
         ▼
┌──────────────────────────────────────┐
│  PricingEngine (Static)              │
├──────────────────────────────────────┤
│ + calculatePrice(b, d, t, df, np): PriceData
│ + calculateSurgeMultiplier(df): Number
│ + calculateTimeMultiplier(): Number
│ + calculateGroupingDiscount(np): Number
│ + getCurrentDemandFactor(rides): Number
│ + getAveragePriceForRoute(d, t): Number
│ + savePriceHistory(data): void
└──────────────────────────────────────┘
```

### 5. Service Layer

```
┌──────────────────────────────┐
│  UserService (Static)        │
├──────────────────────────────┤
│ + createUser(data): User     │
│ + getUserById(id): User      │
│ + updateUserLocation(): User │
│ + updateUserStatus(): User   │
│ + getAvailableDrivers(): User[]
│ + getNearbyPassengers(): User[]
│ + updateRideStats(): void
└──────────────────────────────┘

┌──────────────────────────────┐
│  CabService (Static)         │
├──────────────────────────────┤
│ + createCab(data): Cab       │
│ + getCabById(id): Cab        │
│ + getAvailableCabs(): Cab[]  │
│ + updateCabLocation(): Cab   │
│ + updateCabStatus(): Cab     │
│ + addPassengerToCab(): void  │
│ + removePassengerFromCab(): void
│ + hasCapacity(id): Boolean   │
└──────────────────────────────┘

┌──────────────────────────────┐
│  RideService (Static)        │
├──────────────────────────────┤
│ + createBooking(data): Booking
│ + createRide(data): Ride     │
│ + matchPendingBookings(): Ride[]
│ + cancelBooking(id): Booking │
│ + completeRide(id): Ride     │
│ + getActiveRides(): Ride[]   │
│ + getPendingBookings(): Booking[]
└──────────────────────────────┘
```

### 6. Concurrency Domain

```
┌──────────────────────────────────────┐
│  ConcurrencyManager                  │
├──────────────────────────────────────┤
│ - redis: RedisClient                 │
│ - lockTimeout: Number                │
├──────────────────────────────────────┤
│ + acquireLock(res, ttl): String|null │
│ + releaseLock(res, token): Boolean   │
│ + atomicIncrement(key, inc, max): Num│
│ + atomicDecrement(key, dec, min): Num│
│ + compareAndSet(k, exp, new): Boolean│
│ + publish(channel, msg): void        │
│ + addToSortedSet(k, s, m): void      │
│ + countInRange(k, min, max): Number  │
│ + getWithRetry(k, retries): String   │
└──────────────────────────────────────┘
```

### 7. WebSocket Handler

```
┌──────────────────────────────────────┐
│    WebSocketHandler                  │
├──────────────────────────────────────┤
│ - io: SocketIO                       │
│ - redis: RedisClient                 │
│ - namespaces: Namespace[]            │
├──────────────────────────────────────┤
│ + setupNamespaces(): void            │
│ + handlePassengerConnection(): void  │
│ + handleDriverConnection(): void     │
│ + handleLocationUpdate(s, data): void│
│ + handleRideRequest(s, data): void   │
│ + handleRideCancel(s, data): void    │
│ + handleRideAccept(s, data): void    │
│ + handleRideStart(s, data): void     │
│ + handleRideComplete(s, data): void  │
│ + broadcastRideUpdate(id, update):void
└──────────────────────────────────────┘
```

---

## Design Patterns Used

### 1. **Service Layer Pattern**
**Purpose**: Centralize business logic  
**Implementation**: `UserService`, `CabService`, `RideService`  
**Benefits**:
- Separation of concerns
- Reusable business logic
- Easy testing with mocks
- Consistent data access

**Example**:
```javascript
// Controller delegates to Service
const user = await UserService.getUserById(userId);

// Service encapsulates database logic
static async getUserById(userId) {
  return await User.findOne({ userId });
}
```

### 2. **Factory Pattern**
**Purpose**: Create objects with consistent naming  
**Implementation**: `IDGenerator`  
**Benefits**:
- Consistent ID format
- Centralized ID generation logic
- Easy to change format globally

**Example**:
```javascript
const userId = IDGenerator.generateUserId();
// Returns: USER_1708123456_a1b2c3d4
```

### 3. **Pub/Sub Pattern (Observer)**
**Purpose**: Decouple event producers from consumers  
**Implementation**: Redis Pub/Sub + Socket.io events  
**Benefits**:
- Horizontal scalability
- Real-time updates
- Loose coupling
- Easy event broadcasting

**Example**:
```javascript
// Publisher
await concurrency.publish('ride:updates', {
  rideId: 'RIDE_...',
  status: 'assigned'
});

// Subscriber
redisClient.subscribe('ride:updates', (message) => {
  io.emit('ride:updated', JSON.parse(message));
});
```

### 4. **Singleton Pattern**
**Purpose**: Single instance of expensive resources  
**Implementation**: `redisClient`, `mongoConnection`  
**Benefits**:
- Single connection pool
- Reduced memory usage
- Global access point

**Example**:
```javascript
const { getRedisClient } = require('./config/redis');
const redis = getRedisClient(); // Always same instance
```

### 5. **Strategy Pattern**
**Purpose**: Select algorithm at runtime  
**Implementation**: `PricingEngine` (different multipliers)  
**Benefits**:
- Flexible pricing strategies
- Easy to add new strategies
- Runtime selection

**Example**:
```javascript
// Strategy: Apply surge pricing
const priceWithSurge = PricingEngine.calculatePrice(...);

// Different multipliers as strategies
const surge = this.calculateSurgeMultiplier(demandFactor);
const time = this.calculateTimeMultiplier();
const grouping = this.calculateGroupingDiscount(passengers);
```

### 6. **Repository Pattern**
**Purpose**: Abstract data access  
**Implementation**: Service classes act as repositories  
**Benefits**:
- Flexible data source switching
- Query optimization centralization
- Testability

**Example**:
```javascript
class CabService {
  static async getCabById(cabId) {
    return await Cab.findOne({ cabId });
  }
  
  static async getAvailableCabs() {
    return await Cab.find({ status: 'available', isOnline: true });
  }
}
```

### 7. **Middleware Pattern**
**Purpose**: Process requests/responses  
**Implementation**: Express middleware, Socket.io middleware  
**Benefits**:
- Reusable request processing
- Concerns like auth, validation
- Clean separation

**Example**:
```javascript
app.use(helmet()); // Security headers
app.use(compression()); // Gzip compression
app.use(cors()); // CORS handling

io.use((socket, next) => {
  const userId = socket.handshake.auth.userId;
  if (!userId) return next(new Error('Missing userId'));
  socket.userId = userId;
  next();
});
```

### 8. **Builder Pattern**
**Purpose**: Construct complex objects  
**Implementation**: Could be used for ride creation  
**Benefits**:
- Complex object construction
- Readable code
- Immutability option

### 9. **Adapter Pattern**
**Purpose**: Convert interface to another  
**Implementation**: Socket.io Adapter (Redis)  
**Benefits**:
- Horizontal scaling
- Multiple backend support

---

## Data Flow Diagrams

### Ride Request Flow

```
1. Passenger → POST /api/rides/request
   ↓
2. RideController → RideService.createBooking()
   ↓
3. Database → Save Booking with status='requested'
   ↓
4. WebSocket → Broadcast to drivers via '/driver' namespace
   ↓
5. Matching Engine (every 2s) →
   - Get pending bookings (max 1000)
   - Get available cabs (max 100)
   - Call RideMatchingEngine.matchPassengersToRides()
   ↓
6. For each matched group:
   - Create Ride object
   - Calculate pricing via PricingEngine
   - Update Booking status='accepted'
   - Assign to Cab
   ↓
7. WebSocket → Notify passenger and driver
   - Passenger receives 'ride:accepted'
   - Driver receives 'ride:available'
   ↓
8. Driver accepts via 'ride:accept' event
   ↓
9. Ride status → 'assigned'
   ↓
10. Driver navigates and starts ride via 'ride:start'
    ↓
11. Ride status → 'in-transit'
    ↓
12. Driver completes with distance/duration via 'ride:complete'
    ↓
13. Ride status → 'completed'
    ↓
14. All passengers notified with final fare
```

### Matching Algorithm Flow

```
INPUT:
  - Pending bookings (P[])
  - Available cabs (C[])
  - Current demand factor

ALGORITHM:
  rides = []
  matched_users = {}
  
  FOR each passenger in sorted_by(P, created_at):
    IF passenger in matched_users:
      CONTINUE
    
    nearby_cabs = filter_by_proximity(C, passenger.location, 2km)
    
    IF nearby_cabs is empty:
      CONTINUE
    
    best_cab = NULL
    best_score = INFINITY
    
    FOR each cab in nearby_cabs:
      existing_ride = find_ride(cab)
      
      // Validate constraints
      IF !has_capacity(cab):
        CONTINUE
      
      IF !can_accommodate_luggage(cab, passenger):
        CONTINUE
      
      detour = calculate_detour(passenger, existing_ride)
      
      IF detour > passenger.detour_tolerance:
        CONTINUE
      
      // Score calculation
      score = calculate_score(detour, passenger_count)
      
      IF score < best_score:
        best_score = score
        best_cab = cab
    
    IF best_cab:
      ride = create_or_update_ride(best_cab)
      add_passenger_to_ride(ride, passenger)
      calculate_price(ride, passenger)
      rides.append(ride)
      matched_users[passenger.userId] = True
  
  RETURN rides

TIME COMPLEXITY: O(n² × m)
SPACE COMPLEXITY: O(n × m)

WHERE:
  n = passengers (~1000 max)
  m = cabs (~100 max)
```

### Concurrency Control Flow

```
Lock Acquisition:
  1. Request comes to API
  2. Try to acquire lock: 'ride:matching:lock'
  3. Redis SET NX (atomic)
     - If SET successful: lockToken = UUID
     - If SET fails: Lock already held, return
  4. Execute critical section
  5. Finally: Release lock using same token
  
  Result:
  ┌─────────────────────────────┐
  │ Lock Holder 1 (T=0)         │ (Processes matching)
  │ Lock Holder 2 (T=2)   WAIT  │ (Waits for release)
  │ Lock Holder 3 (T=4)   WAIT  │ (Waits for release)
  └─────────────────────────────┘

Atomicity Guarantee:
  - Redis Lua scripts ensure atomic execution
  - No race conditions on status updates
  - Safe concurrent reads from multiple processes

Rate Limiting:
  - Token bucket algorithm via sorted sets
  - O(1) per check
  - Fair distribution across users
```

---

## Error Handling Strategy

```
┌─────────────────────────────────────────┐
│        API Request                      │
└────────────────┬────────────────────────┘
                 │
                 ▼
        ┌─────────────────┐
        │ Input Validation│
        └────────┬────────┘
                 │
            ┌────┴─────┐
            │ Valid?    │
            ├─Yes──┐    ├─No─────────────────┐
            │      │    │                    │
            ▼      ▼    ▼                    ▼
      Authenticate  ┌──────────────┐  ┌──────────────┐
            │       │ 400 Error    │  │ Validation   │
            │       │ Bad Request  │  │ Error        │
            │       └──────────────┘  └──────────────┘
            ▼
      Execute Business Logic
            │
        ┌───┴────┐
        │ Error?  │
        ├─Yes────────────────────┐
        │                        │
        ▼                        ▼
    Check Error Type      ┌──────────────┐
        │                 │ Catch Block  │
    ┌───┴─────────────┬───┴──────────────┬──────────────┐
    │                 │                  │              │
    ▼                 ▼                  ▼              ▼
Not Found      Rate Limited      Auth Error    Server Error
  (404)            (429)            (401)         (500)
```

---

## Performance Optimization Strategy

```
DATABASE LAYER:
  ├─ Compound Indexing
  │  └─ {status: 1, isOnline: 1}
  ├─ Query Optimization
  │  └─ Use lean() for read-only queries
  └─ Connection Pooling
     └─ Max 100 connections

CACHING LAYER:
  ├─ User Status Cache
  │  └─ TTL: Session duration (90%+ hit rate)
  ├─ Cab Availability Cache
  │  └─ TTL: 5 seconds (85%+ hit rate)
  ├─ Active Rides Cache
  │  └─ TTL: 2 seconds (95%+ hit rate)
  └─ Price Estimates Cache
     └─ TTL: 60 seconds (60%+ hit rate)

ALGORITHM LAYER:
  ├─ Matching Engine
  │  └─ Runs every 2s (not on-demand)
  │     Max 300ms execution time
  ├─ Early Exit Optimization
  │  └─ No cabs available → skip matching
  ├─ Greedy Selection
  │  └─ O(n×m) instead of O(n×m×p)
  └─ Constraint Checking
     └─ Filter before expensive calculations

API LAYER:
  ├─ Compression (gzip)
  ├─ HTTP Keep-Alive
  ├─ Response Pagination
  ├─ Field Selection (projection)
  └─ Rate Limiting
     └─ 100 requests/sec per user

INFRASTRUCTURE:
  ├─ Horizontal Scaling
  │  └─ Multiple Node processes
  ├─ Load Balancing
  │  └─ Round-robin distribution
  ├─ CDN
  │  └─ Static assets
  └─ Monitoring
     └─ Real-time metrics
```

---

## Sequence Diagrams

### Ride Booking Sequence

```
Passenger        API         Service       Database        WebSocket
   │              │             │              │               │
   ├─POST request─→           │              │               │
   │              │             │              │               │
   │              ├─validate───→            │               │
   │              │             │              │               │
   │              ├─create booking─────────→              │
   │              │             │              │               │
   │              │             │←─Booking─────              │
   │              │←─response───┤              │               │
   │←─201 Created──              │              │               │
   │              │             │              ├─broadcast────→|
   │              │             │              │          Drivers
   │              │             │              │          receive
   │              │             │              │          'ride:available'
   │              │             │              │               │
   │              │             (Matching Engine kicks in every 2s)
   │              │             │              │               │
   │              │      Match passengers    │               │
   │              │      with cabs           │               │
   │              │             │              │               │
   │              │      Update bookings     │               │
   │              │             │              ├─notify────────→|
   │              │             │              │          Passenger
   │              │             │              │          'ride:accepted'
   │←─WebSocket notification─────────────────────────────────┤
   │          'Your ride has been accepted'                  │
```

### Real-time Cancellation Sequence

```
Passenger    Socket.io     Service      Database     Driver
   │             │            │            │            │
   ├─emit────────→            │            │            │
   │'ride:cancel'│            │            │            │
   │             │            │            │            │
   │             ├─validate───→            │            │
   │             │            │            │            │
   │             ├─cancel booking────────→│            │
   │             │            │            │            │
   │             │            ├─find ride─┤            │
   │             │            │            │            │
   │             │            ├─update status─────────→│
   │             │            │            │            │
   │             ├─notify─────→           │            │
   │← 'cancelled'│            │            │            │
   │             │            ├─broadcast to driver────→|
   │             │            │            │   'passenger
   │             │            │            │    cancelled'
   │             │            │            │            │
   └─────────────┴────────────┴────────────┴────────────┘
```

---

## Testing Strategy

```
UNIT TESTS:
  ├─ Algorithm Tests
  │  ├─ RideMatchingEngine
  │  │  ├─ Match nearby passengers
  │  │  ├─ Respect luggage constraints
  │  │  ├─ Detour tolerance validation
  │  │  └─ Least detour selection
  │  └─ PricingEngine
  │     ├─ Base fare calculation
  │     ├─ Surge multiplier
  │     ├─ Time multiplier
  │     └─ Grouping discount
  ├─ Service Tests (mocked DB)
  │  ├─ UserService
  │  ├─ CabService
  │  └─ RideService
  └─ Utility Tests
     └─ Geolocation, Concurrency

INTEGRATION TESTS:
  ├─ API Endpoints
  │  ├─ User registration
  │  ├─ Cab registration
  │  ├─ Ride request flow
  │  └─ Cancellation flow
  ├─ Database Operations
  │  └─ Transactions, indexes
  └─ WebSocket Events
     └─ Connection, messaging

LOAD TESTS:
  ├─ 10k concurrent users
  ├─ 100 requests/second
  ├─ Latency < 300ms
  └─ No memory leaks

E2E TESTS:
  ├─ Complete ride lifecycle
  ├─ Multiple passengers per ride
  ├─ Cancellation scenarios
  └─ Error recovery
```

This comprehensive LLD document provides the foundation for understanding and maintaining the system architecture.

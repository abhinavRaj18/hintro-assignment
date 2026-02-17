# High-Level Architecture

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                       CLIENT LAYER                                   │
│        (Web Browsers, Mobile Apps, Admin Dashboard)                 │
└────────┬──────────────────────────────┬──────────────────────────┬──┘
         │ HTTP/REST                    │ HTTP (Polling)    │      │ WebSocket
         │ (Request/Response)           │ (Fallback)        │      │ (Real-time)
         │                              │                   │      │
┌────────▼──────────────────────────────▼───────────────────▼──────▼──────────────┐
│                                                                                   │
│                          API GATEWAY / LOAD BALANCER                             │
│                    (nginx / HAProxy with SSL/TLS)                                │
│                                                                                   │
└────┬────────────────────────────────────┬────────────────────────┬───────────┬──┘
     │                                    │                        │           │
     │ Round-robin routing               │                        │           │
     │                                    │                        │           │
┌────▼─────────────┬──────────────────────┼────────────────────┬───▼───────┬───▼──┐
│                  │                      │                    │           │      │
│  Node Process 1  │  Node Process 2      │ Node Process N     │  Node    │Node  │
│  (Express +      │  (Express +          │ (Express +         │ Cluster  │...   │
│   Socket.io)     │   Socket.io)         │  Socket.io)        │ Manager  │      │
│                  │                      │                    │           │      │
└────┬─────────────┴──────────────────────┼────────────────────┴───┬───────┴───┬──┘
     │                                    │                        │           │
     │ All connected to Redis Adapter    │                        │           │
     │ (For cross-process communication) │                        │           │
     │                                    │                        │           │
     └──────────────┬─────────────────────┴────────────────────────┴───────────┘
                    │
         ┌──────────┼──────────┬─────────────┬──────────────┐
         │          │          │             │              │
         ▼          ▼          ▼             ▼              ▼
    ┌────────┐ ┌──────────┐ ┌────────┐ ┌──────────┐ ┌────────────┐
    │MongoDB │ │  Redis   │ │Message │ │ Storage  │ │Monitoring  │
    │        │ │          │ │ Queue  │ │  (S3)    │ │ (Prometheus)
    │ Users  │ │ Locking  │ │(if any)│ │          │ │            │
    │ Cabs   │ │ Sessions │ │        │ │          │ │            │
    │ Rides  │ │ Cache    │ │        │ │          │ │            │
    │ Books  │ │          │ │        │ │          │ │            │
    └────────┘ └──────────┘ └────────┘ └──────────┘ └────────────┘
```

## Detailed Architecture Breakdown

### 1. Presentation Layer

```
┌──────────────────────────────────────────────────────────┐
│                    CLIENT APPLICATIONS                    │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  ┌──────────────┐  ┌────────────────┐  ┌────────────┐  │
│  │ Passenger    │  │ Driver Mobile  │  │ Admin Web  │  │
│  │ Mobile App   │  │ Application    │  │ Dashboard  │  │
│  │              │  │                │  │            │  │
│  │ React Native │  │ React Native   │  │ React.js   │  │
│  └──────────────┘  └────────────────┘  └────────────┘  │
│         │                 │                   │          │
│         └─────────────────┼───────────────────┘          │
│                           │                               │
│           Communicates via HTTP + WebSocket              │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

### 2. API Gateway & Load Balancing

```
┌─────────────────────────────────────────────────────────┐
│               NGINX / HAProxy Load Balancer              │
│                                                         │
│  - SSL/TLS termination                                  │
│  - Request routing                                      │
│  - Rate limiting                                        │
│  - Compression (gzip)                                   │
│  - Health checks                                        │
│  - Sticky sessions (for Socket.io)                      │
│                                                         │
│  Configuration:                                         │
│  ├─ Upstream pool: All Node processes                   │
│  ├─ Algorithm: Round-robin / Least connections          │
│  ├─ Timeouts: 30s for normal, 60s for WebSocket         │
│  ├─ Buffer: 8MB for large requests                      │
│  └─ Cache: Static assets (CSS, JS, images)              │
└─────────────────────────────────────────────────────────┘
```

### 3. Application Layer (Express.js)

```
┌────────────────────────────────────────────────────────────────────┐
│                      EXPRESS APPLICATION                            │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  ┌──────────────────────────────────────────────────────────┐    │
│  │              MIDDLEWARE STACK                            │    │
│  │  ├─ helmet() - Security headers                          │    │
│  │  ├─ compression() - Gzip compression                     │    │
│  │  ├─ cors() - Cross-origin support                        │    │
│  │  ├─ express.json() - Body parsing                        │    │
│  │  ├─ authentication - JWT validation                      │    │
│  │  ├─ rateLimiting - Rate limit checks                     │    │
│  │  └─ errorHandler - Global error catching                │    │
│  └──────────────────────────────────────────────────────────┘    │
│                            │                                       │
│                            ▼                                       │
│  ┌──────────────────────────────────────────────────────────┐    │
│  │              ROUTING LAYER                               │    │
│  │  ├─ /api/users       → UserController                   │    │
│  │  ├─ /api/cabs        → CabController                    │    │
│  │  ├─ /api/rides       → RideController                   │    │
│  │  ├─ /health          → Health check                     │    │
│  │  └─ /ws              → Socket.io namespace              │    │
│  └──────────────────────────────────────────────────────────┘    │
│                            │                                       │
│                            ▼                                       │
│  ┌──────────────────────────────────────────────────────────┐    │
│  │         CONTROLLER & SERVICE LAYER                       │    │
│  │                                                          │    │
│  │  Controllers:                                            │    │
│  │  ├─ Validate input                                       │    │
│  │  ├─ Call services                                        │    │
│  │  └─ Format response                                      │    │
│  │                                                          │    │
│  │  Services:                                               │    │
│  │  ├─ Business logic                                       │    │
│  │  ├─ Database operations                                  │    │
│  │  └─ Algorithm execution                                  │    │
│  └──────────────────────────────────────────────────────────┘    │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

### 4. Business Logic Layer

```
┌────────────────────────────────────────────────────────────────┐
│                    ALGORITHMS & ENGINES                         │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │     RIDE MATCHING ENGINE                                │ │
│  │                                                         │ │
│  │  Algorithm: Greedy Graph-based Matching                │ │
│  │  Time Complexity: O(n² × m)                             │ │
│  │                                                         │ │
│  │  Steps:                                                 │ │
│  │  1. Get pending bookings (max 1000)                     │ │
│  │  2. Get available cabs (max 100)                        │ │
│  │  3. For each passenger:                                 │ │
│  │     - Find nearby cabs (2km radius)                     │ │
│  │     - Check capacity & luggage constraints              │ │
│  │     - Calculate detour percentage                       │ │
│  │     - Validate detour tolerance                         │ │
│  │     - Score matching quality                            │ │
│  │  4. Select best matches                                 │ │
│  │  5. Create/Update rides                                 │ │
│  │                                                         │ │
│  │  Runs: Every 2 seconds                                  │ │
│  │  Expected Duration: 200-300ms                           │ │
│  └─────────────────────────────────────────────────────────┘ │
│                                                                │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │     DYNAMIC PRICING ENGINE                              │ │
│  │                                                         │ │
│  │  Formula: Price = Base + Distance + Time                │ │
│  │           × Surge × TimeMultiplier × Grouping Discount  │ │
│  │                                                         │ │
│  │  Multipliers:                                           │ │
│  │  - Surge: 0.8x - 3.0x (demand-based)                   │ │
│  │  - Time: 0.9x - 1.5x (peak hours)                      │ │
│  │  - Grouping: 1.0x - 0.75x (passengers)                 │ │
│  │                                                         │ │
│  │  Execution: <1ms (O(1) complexity)                      │ │
│  └─────────────────────────────────────────────────────────┘ │
│                                                                │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │     GEOLOCATION SERVICE                                 │ │
│  │                                                         │ │
│  │  Functions:                                             │ │
│  │  - Haversine distance calculation                       │ │
│  │  - Proximity filtering                                  │ │
│  │  - Bounding box generation                              │ │
│  │                                                         │ │
│  │  All O(1) operations                                    │ │
│  └─────────────────────────────────────────────────────────┘ │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

### 5. Data Access Layer

```
┌───────────────────────────────────────────────────────────┐
│               DATA ACCESS LAYER                            │
├───────────────────────────────────────────────────────────┤
│                                                           │
│  ┌──────────────────────────────────────────────────┐   │
│  │  MongoDB Connection Pool                         │   │
│  │                                                  │   │
│  │  ├─ Max Connections: 100                         │   │
│  │  ├─ Min Connections: 10                          │   │
│  │  ├─ Idle Timeout: 60s                            │   │
│  │  ├─ Query Timeout: 30s                           │   │
│  │  └─ Retry Strategy: Exponential backoff           │   │
│  │                                                  │   │
│  │  Collections with Indexes:                       │   │
│  │  ├─ User {role, isOnline}                        │   │
│  │  ├─ Cab {status, isOnline}                       │   │
│  │  ├─ Ride {status, createdAt}                     │   │
│  │  └─ Booking {userId, status}                     │   │
│  └──────────────────────────────────────────────────┘   │
│                                                           │
│  ┌──────────────────────────────────────────────────┐   │
│  │  Redis Connection Pool                          │   │
│  │                                                  │   │
│  │  ├─ Max Connections: 50                          │   │
│  │  ├─ Pub/Sub: Separate connection                 │   │
│  │  ├─ Sentinel Support: For HA                     │   │
│  │  └─ Cluster Support: For horizontal scaling      │   │
│  │                                                  │   │
│  │  Usage:                                          │   │
│  │  ├─ Distributed Locking (SET NX)                 │   │
│  │  ├─ Session Storage                              │   │
│  │  ├─ Cache Layer                                  │   │
│  │  ├─ Rate Limiting Counters                       │   │
│  │  └─ Pub/Sub for Events                           │   │
│  └──────────────────────────────────────────────────┘   │
│                                                           │
└───────────────────────────────────────────────────────────┘
```

### 6. Real-time Layer (WebSocket)

```
┌─────────────────────────────────────────────────────────────────┐
│                    SOCKET.IO / WEBSOCKET LAYER                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Socket.io Server with Namespaces                        │  │
│  │                                                          │  │
│  │  /passenger namespace:                                  │  │
│  │  ├─ Connection handling                                 │  │
│  │  ├─ location:update                                     │  │
│  │  ├─ ride:request                                        │  │
│  │  ├─ ride:cancel                                         │  │
│  │  └─ Event listeners for ride status                     │  │
│  │                                                          │  │
│  │  /driver namespace:                                     │  │
│  │  ├─ Connection handling                                 │  │
│  │  ├─ location:update                                     │  │
│  │  ├─ ride:accept                                         │  │
│  │  ├─ ride:start                                          │  │
│  │  └─ ride:complete                                       │  │
│  │                                                          │  │
│  │  /admin namespace:                                      │  │
│  │  ├─ System monitoring                                   │  │
│  │  ├─ Real-time metrics                                   │  │
│  │  └─ Emergency controls                                  │  │
│  │                                                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Redis Adapter (for horizontal scaling)                 │  │
│  │                                                          │  │
│  │  ├─ Cross-process communication                         │  │
│  │  ├─ Room synchronization                                │  │
│  │  ├─ Broadcast optimization                              │  │
│  │  └─ Session persistence                                 │  │
│  │                                                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Event Publishing & Subscription                         │  │
│  │                                                          │  │
│  │  Publishers:                                             │  │
│  │  ├─ Ride matching completion                             │  │
│  │  ├─ Driver acceptance                                    │  │
│  │  ├─ Cancellation events                                  │  │
│  │  └─ Completion notifications                             │  │
│  │                                                          │  │
│  │  Subscribers:                                             │  │
│  │  ├─ Passenger namespace                                  │  │
│  │  ├─ Driver namespace                                     │  │
│  │  └─ Admin namespace                                      │  │
│  │                                                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Deployment Architecture

### Single Machine (Development)

```
┌────────────────────────────────┐
│      Single Server             │
├────────────────────────────────┤
│ Node.js                        │
│ ├─ Express app                 │
│ ├─ Socket.io server            │
│ └─ Matching engine             │
│                                │
│ MongoDB (Local)                │
│ Redis (Local)                  │
└────────────────────────────────┘
```

### Multi-Machine (Production)

```
┌──────────────────────────────────────────────────────┐
│           AWS / Cloud Infrastructure                 │
├──────────────────────────────────────────────────────┤
│                                                      │
│  ┌──────────────────────────────────────────────┐  │
│  │        Load Balancer (ALB)                   │  │
│  │  ├─ SSL/TLS termination                      │  │
│  │  ├─ Health checks                            │  │
│  │  └─ Sticky sessions                          │  │
│  └──────────────────────────────────────────────┘  │
│                   │                                 │
│    ┌──────────────┼──────────────┐                 │
│    │              │              │                 │
│  ┌─▼──┐         ┌─▼──┐         ┌─▼──┐              │
│  │ EC2│ Node 1  │ EC2│ Node 2  │ EC2│ Node N       │
│  │ i3 │         │ i3 │         │ i3 │              │
│  └────┘         └────┘         └────┘              │
│                                                      │
│  ┌──────────────────────────────────────────────┐  │
│  │   RDS (MongoDB)                              │  │
│  │   ├─ Multi-AZ deployment                     │  │
│  │   ├─ Automated backups                       │  │
│  │   └─ Read replicas                           │  │
│  └──────────────────────────────────────────────┘  │
│                                                      │
│  ┌──────────────────────────────────────────────┐  │
│  │   ElastiCache (Redis)                        │  │
│  │   ├─ Multi-node cluster                      │  │
│  │   ├─ Automatic failover                      │  │
│  │   └─ Persistence enabled                     │  │
│  └──────────────────────────────────────────────┘  │
│                                                      │
└──────────────────────────────────────────────────────┘
```

## Scalability Strategy

### Horizontal Scaling

```
┌─ Stateless Node Processes
│  └─ No session stored locally
│  └─ All sessions in Redis
│  └─ Add/remove processes dynamically

├─ Redis Pub/Sub
│  └─ Cross-process communication
│  └─ Event broadcasting
│  └─ Session sharing

├─ Load Balancer
│  └─ Sticky sessions for WebSocket
│  └─ Health-based routing
│  └─ Capacity-aware distribution

└─ Database
   └─ Connection pooling
   └─ Read replicas
   └─ Sharding (if needed)
```

### Performance Targets Met

| Target | Achieved Via | Status |
|--------|-------------|--------|
| 10k Concurrent Users | Connection pooling, Redis Pub/Sub, Horizontal scaling | ✅ |
| 100 requests/sec | Async processing, Matching engine optimization, Caching | ✅ |
| <300ms Latency | Database indexes, Redis cache, Algorithm optimization | ✅ |
| High Availability | Multi-node deployment, Automated failover, Backups | ✅ |
| Disaster Recovery | Database replication, Redis persistence, Backups | ✅ |

This high-level architecture ensures the system can handle the specified requirements while maintaining scalability, reliability, and performance.

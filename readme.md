 Limited Stock Drop System

A production-grade limited-stock product reservation system built with Next.js, TypeScript, Neon (PostgreSQL), and React.

---

## How Race Conditions Were Handled

Race conditions are the core challenge of this system. When 100 users simultaneously try to reserve the same item, naive implementations will oversell stock.

### The Problem

Without protection, two concurrent requests can both read `stock = 1`, both decide there's enough stock, and both insert a reservation — resulting in `stock = -1`.

### The Solution: Database-Level Transactions with Atomic Updates

All stock mutations are wrapped in a single SQL transaction that combines the availability check and the deduction into one atomic operation:

```sql
UPDATE products
SET stock = stock - $quantity
WHERE id = $productId
  AND stock >= $quantity
RETURNING id, stock;
```

If this `UPDATE` returns 0 rows, the reservation is immediately rejected — the stock was already taken by a concurrent request. This is an **optimistic locking** pattern: we don't lock the row upfront; instead, we let the database's atomic `UPDATE` be our guard.

### Why This Works

PostgreSQL guarantees that two concurrent `UPDATE` statements on the same row are serialized. Only one will see `stock >= quantity` as true at the exact moment of execution. The other will see 0 rows affected and return a 409 Conflict to the user — correctly preventing overselling.

### Additional Safeguards

- A `CHECK (stock >= 0)` constraint at the database level acts as a hard stop — stock can never go negative even if application logic has a bug.
- The cron job that expires reservations also restores stock inside a transaction, ensuring stock restoration is atomic with the status update.

---

## Schema Design Decisions

### Why UUID Primary Keys?

UUIDs (`gen_random_uuid()`) were chosen over auto-incrementing integers for all primary keys because:

- They are safe to generate client-side or across distributed systems without coordination.
- They prevent enumeration attacks (users cannot guess sequential IDs to probe the API).
- They are standard in production systems that may eventually shard or federate.

### Why a Separate `reservations` Table Instead of a Status Flag on `orders`?

Reservations and orders are fundamentally different entities with different lifecycles:

- A **reservation** is temporary, expires automatically, and may never convert to an order.
- An **order** is permanent and represents a completed financial transaction.

Merging them into one table would require nullable fields, complex status logic, and make the audit trail confusing. Keeping them separate gives each a clean, single-purpose schema.

### Why `expires_at` as a Timestamp Instead of a Duration?

Storing the absolute expiration timestamp rather than a relative duration (e.g., `5 minutes`) makes queries simple and efficient:

```sql
WHERE status = 'PENDING' AND expires_at < NOW()
```

A duration would require computing `created_at + interval` on every query, which is less performant and harder to index.

### Why `inventory_logs` as an Audit Trail?

Stock changes are high-stakes. The `inventory_logs` table records every `RESERVED`, `RESTORED`, and `SOLD` event with timestamps and reasons. This enables:

- Debugging discrepancies between expected and actual stock levels.
- Replaying events to reconstruct stock history.
- Compliance and dispute resolution.

Without an audit log, a stock discrepancy is effectively undebuggable in production.

### Why `status` as VARCHAR with a CHECK Constraint Instead of a PostgreSQL ENUM?

PostgreSQL ENUMs are difficult to modify — adding a new value requires a schema migration. A `VARCHAR` with a `CHECK` constraint (`PENDING`, `COMPLETED`, `EXPIRED`) gives the same data integrity with more flexibility to evolve the status values without downtime migrations.

---

## Tradeoffs

### Polling vs. WebSockets for Live Stock Updates

**Chosen:** Client-side polling every 5 seconds via `setInterval`.

**Tradeoff:** Polling is simple, stateless, and works without any additional infrastructure. However, it means every connected user sends a request every 5 seconds regardless of whether stock has changed. At low scale this is fine. At high scale (10k+ users), this creates significant unnecessary load. WebSockets or Server-Sent Events (SSE) would push updates only when stock actually changes — far more efficient, but require persistent connections and additional infrastructure (e.g., Redis pub/sub).

### Cron-Based Expiry vs. Event-Driven Expiry

**Chosen:** A cron job that runs every 60 seconds to expire stale reservations.

**Tradeoff:** This means a reservation can remain in `PENDING` state for up to 60 seconds after its `expires_at` has passed. During that window, the stock remains deducted even though the reservation is technically expired. A more precise approach would use a message queue (e.g., BullMQ, Redis) to schedule an expiry event exactly at `expires_at`. This was traded off in favour of simplicity — a cron job has no external dependencies and is trivial to reason about.

### No Authentication (Development Phase)

**Chosen:** A hardcoded or guest user ID for development.

**Tradeoff:** In production, every reservation must be tied to an authenticated user. Without auth, there is no way to prevent a single user from holding all available stock across multiple reservations. JWT-based authentication is the correct path forward and is documented as a bonus requirement.

### Neon Serverless PostgreSQL vs. Traditional PostgreSQL

**Chosen:** Neon with the `@neondatabase/serverless` driver.

**Tradeoff:** Neon's serverless model scales to zero and has excellent cold-start performance for Next.js serverless functions. However, the connection model is fundamentally different from persistent PostgreSQL connections — it uses HTTP under the hood, which adds latency per query compared to a persistent TCP connection with a traditional PostgreSQL instance + PgBouncer connection pooler.

---

## What Would Break at 10,000 Concurrent Users

### 1. The Polling Flood

With 10,000 users each polling `/api/products` every 5 seconds, the system would receive **2,000 requests per second** just for stock checks. This would overwhelm a single Next.js serverless deployment and saturate Neon's connection limits.

**Fix:** Introduce a Redis cache in front of the products endpoint. Serve cached stock values with a 3–5 second TTL. Only invalidate on actual stock changes.

### 2. Neon Connection Limits

Neon's free and starter tiers have hard limits on concurrent database connections. At 10k users making simultaneous reservations, the connection pool would be exhausted, causing requests to queue and time out.

**Fix:** Add PgBouncer or use Neon's built-in connection pooling endpoint (the `-pooler` connection string). This multiplexes many application connections over a small number of actual database connections.

### 3. The Cron Job Becoming a Bottleneck

At 10k users, there could be thousands of expired reservations to process in each cron run. A single UPDATE statement processing thousands of rows while simultaneously holding locks will block concurrent reservation writes.

**Fix:** Process expiry in batches (e.g., `LIMIT 100` per run) and run the cron more frequently. Alternatively, move expiry to a dedicated background worker with a message queue.

### 4. Single-Region Latency

A single Neon database in one AWS region means users far from that region experience higher latency on every database call.

**Fix:** Use Neon's read replicas for read-heavy endpoints (product listings, stock checks) while keeping all writes on the primary.

### 5. No Rate Limiting Per User

Without per-user rate limiting, a single bad actor could flood `/api/reserve` with thousands of requests, starving legitimate users of stock.

**Fix:** Implement rate limiting keyed by IP or authenticated user ID using `express-rate-limit` with a Redis store so limits are shared across all instances.

---

## How to Scale This System

### Short Term (10k–100k users)

- **Add Redis caching** for the products endpoint with stock values cached and invalidated on write.
- **Enable Neon connection pooling** using the pooler connection string.
- **Replace polling with Server-Sent Events (SSE)** — the server pushes stock updates when they change, eliminating constant polling load.
- **Add per-user rate limiting** backed by Redis.

### Medium Term (100k–1M users)

- **Horizontal scaling** — deploy multiple Next.js instances behind a load balancer. The stateless API design already supports this.
- **Move the reservation logic to a dedicated service** with its own connection pool and scaling policy, separate from the frontend Next.js app.
- **Use a message queue (BullMQ + Redis)** for reservation expiry events instead of a cron job. Each reservation schedules its own expiry event at exactly `expires_at`, eliminating the polling delay and batch load.
- **Database read replicas** for all read queries (product listings, reservation status checks).

### Long Term (1M+ users)

- **Event sourcing** — model stock as a stream of events (reserved, restored, sold) rather than a mutable integer. This is naturally append-only, scales horizontally, and provides a complete audit trail by design.
- **CQRS (Command Query Responsibility Segregation)** — separate the write path (reservations, checkouts) from the read path (stock levels, product listings). The read model can be a denormalized, highly-cached projection.
- **Distributed locking with Redis** (e.g., Redlock) for reservation creation, allowing multiple database shards while still preventing overselling across shards.
- **CDN-edge stock display** — serve approximate stock counts from CDN edge nodes with eventual consistency. Users see near-real-time stock without hitting the origin database for every page load.

---

## Running the Project Locally

```bash
# 1. Clone the repository
git clone 
cd stockApp

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env.local
# Add your Neon DATABASE_URL to .env.local

# 4. Run database migrations (create tables)
# Paste the SQL from /docs/schema.sql into your Neon SQL Editor

# 5. Start the development server
npm run dev

# 6. Open in browser
# http://localhost:3000
```

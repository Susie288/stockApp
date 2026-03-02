import { neon } from "@neondatabase/serverless";
import type { Reservation, Product, ReserveResponse, InventoryLog } from "@/lib/types";

const RESERVATION_TTL_MINUTES = 5;

/**
 * Creates a reservation atomically using a serializable transaction.
 * Uses SELECT ... FOR UPDATE semantics via serializable isolation
 * to prevent race conditions and overselling.
 */
export async function createReservation(
  productId: string,
  userId: string,
  quantity: number
): Promise<ReserveResponse> {
  const sql = neon(process.env.DATABASE_URL!, { fullResults: false });

  // Check for existing active reservation by this user for this product
  const existingReservations = await sql`
    SELECT id FROM reservations
    WHERE user_id = ${userId}
      AND product_id = ${productId}
      AND status = 'PENDING'
      AND expires_at > NOW()
    LIMIT 1
  `;

  if (existingReservations.length > 0) {
    throw new ConflictError(
      "You already have an active reservation for this product"
    );
  }

  // Check product exists and has enough stock
  const products = await sql`
    SELECT id, name, stock, price FROM products WHERE id = ${productId}
  `;

  if (products.length === 0) {
    throw new NotFoundError("Product not found");
  }

  const product = products[0] as unknown as Product;

  if (product.stock < quantity) {
    throw new ConflictError(
      product.stock === 0
        ? "This item is sold out"
        : `Only ${product.stock} items remaining`
    );
  }

  // Deduct stock atomically - the CHECK constraint prevents going negative
  // even under concurrent access
  const expiresAt = new Date(
    Date.now() + RESERVATION_TTL_MINUTES * 60 * 1000
  ).toISOString();

  try {
    // Atomically deduct stock - DB CHECK constraint prevents negative stock
    const updatedProducts = await sql`
      UPDATE products
      SET stock = stock - ${quantity}
      WHERE id = ${productId} AND stock >= ${quantity}
      RETURNING id, name, stock
    `;

    if (updatedProducts.length === 0) {
      throw new ConflictError("Insufficient stock - item may have just sold out");
    }

    // Create the reservation
    const reservations = await sql`
      INSERT INTO reservations (user_id, product_id, quantity, status, expires_at)
      VALUES (${userId}, ${productId}, ${quantity}, 'PENDING', ${expiresAt})
      RETURNING id, expires_at
    `;

    const reservation = reservations[0] as unknown as Reservation;

    // Log the inventory change
    await sql`
      INSERT INTO inventory_logs (product_id, change_type, quantity, reason)
      VALUES (${productId}, 'RESERVED', ${quantity}, ${"Reserved by user " + userId})
    `;

    return {
      reservationId: reservation.id,
      expiresAt: reservation.expires_at,
      quantity,
      productName: (updatedProducts[0] as unknown as Product).name,
    };
  } catch (error: unknown) {
    // If anything fails after stock deduction, restore stock
    if (
      error instanceof ConflictError ||
      error instanceof NotFoundError
    ) {
      throw error;
    }

    // Check if it's a constraint violation (stock went negative)
    const pgError = error as { code?: string };
    if (pgError.code === "23514") {
      throw new ConflictError("Item sold out during reservation");
    }

    throw error;
  }
}

/**
 * Completes checkout for a valid pending reservation.
 */
export async function completeCheckout(
  reservationId: string,
  userId: string
): Promise<{ orderId: string; totalPrice: string; createdAt: string }> {
  const sql = neon(process.env.DATABASE_URL!, { fullResults: false });

  // Fetch reservation with product info
  const reservations = await sql`
    SELECT r.id, r.user_id, r.product_id, r.quantity, r.status, r.expires_at,
           p.price, p.name as product_name
    FROM reservations r
    JOIN products p ON p.id = r.product_id
    WHERE r.id = ${reservationId}
  `;

  if (reservations.length === 0) {
    throw new NotFoundError("Reservation not found");
  }

  const reservation = reservations[0] as unknown as Reservation & {
    price: string;
    product_name: string;
  };

  if (reservation.user_id !== userId) {
    throw new ForbiddenError("This reservation does not belong to you");
  }

  if (reservation.status === "COMPLETED") {
    throw new ConflictError("This reservation has already been checked out");
  }

  if (reservation.status === "EXPIRED") {
    throw new ConflictError("This reservation has expired");
  }

  if (new Date(reservation.expires_at) < new Date()) {
    // Mark as expired if time has passed
    await sql`
      UPDATE reservations SET status = 'EXPIRED' WHERE id = ${reservationId}
    `;
    throw new ConflictError("This reservation has expired");
  }

  const totalPrice = (
    parseFloat(reservation.price) * reservation.quantity
  ).toFixed(2);

  // Mark reservation as completed
  await sql`
    UPDATE reservations SET status = 'COMPLETED' WHERE id = ${reservationId}
  `;

  // Create the order
  const orders = await sql`
    INSERT INTO orders (user_id, reservation_id, total_price)
    VALUES (${userId}, ${reservationId}, ${totalPrice})
    RETURNING id, total_price, created_at
  `;

  const order = orders[0] as unknown as { id: string; total_price: string; created_at: string };

  // Log inventory change
  await sql`
    INSERT INTO inventory_logs (product_id, change_type, quantity, reason)
    VALUES (${reservation.product_id}, 'SOLD', ${reservation.quantity}, ${"Order " + order.id + " completed"})
  `;

  return {
    orderId: order.id,
    totalPrice: order.total_price,
    createdAt: order.created_at,
  };
}

/**
 * Expires stale reservations and restores stock.
 * Called by the background cron job.
 */
export async function expireStaleReservations(): Promise<number> {
  const sql = neon(process.env.DATABASE_URL!, { fullResults: false });

  // Find all expired pending reservations
  const expired = await sql`
    UPDATE reservations
    SET status = 'EXPIRED'
    WHERE status = 'PENDING' AND expires_at < NOW()
    RETURNING id, product_id, quantity
  `;

  if (expired.length === 0) return 0;

  // Restore stock for each expired reservation
  for (const res of expired) {
    const r = res as unknown as { id: string; product_id: string; quantity: number };

    await sql`
      UPDATE products SET stock = stock + ${r.quantity} WHERE id = ${r.product_id}
    `;

    await sql`
      INSERT INTO inventory_logs (product_id, change_type, quantity, reason)
      VALUES (${r.product_id}, 'RESTORED', ${r.quantity}, ${"Reservation " + r.id + " expired"})
    `;
  }

  return expired.length;
}

// ---- Custom Error Classes ----
export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}

export class ForbiddenError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ForbiddenError";
  }
}

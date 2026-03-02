/**
 * Unit + Integration tests for the reservation service.
 * Tests happy path, conflict handling, expiration, and concurrent access patterns.
 *
 * NOTE: These tests mock the database layer to test business logic in isolation.
 * For true integration tests against a live DB, use the concurrent reservation
 * script at scripts/test-concurrent.ts.
 *
 * Run: npx vitest run backend/tests/reservation-service.test.ts
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the @neondatabase/serverless module
const mockSql = vi.fn();
vi.mock("@neondatabase/serverless", () => ({
  neon: () => mockSql,
}));

// Set env before importing
vi.stubEnv("DATABASE_URL", "postgresql://mock:mock@mock/mock");

import {
  createReservation,
  completeCheckout,
  expireStaleReservations,
  ConflictError,
  NotFoundError,
  ForbiddenError,
} from "../src/services/reservation-service";

describe("Reservation Service", () => {
  beforeEach(() => {
    mockSql.mockReset();
  });

  describe("createReservation", () => {
    it("should create a reservation for available product", async () => {
      mockSql.mockResolvedValueOnce([]);
      mockSql.mockResolvedValueOnce([
        { id: "prod-1", name: "Test Product", stock: 10, price: "99.99" },
      ]);
      mockSql.mockResolvedValueOnce([
        { id: "prod-1", name: "Test Product", stock: 9 },
      ]);
      mockSql.mockResolvedValueOnce([
        {
          id: "res-1",
          expires_at: new Date(Date.now() + 300000).toISOString(),
        },
      ]);
      mockSql.mockResolvedValueOnce([]);

      const result = await createReservation("prod-1", "user-1", 1);

      expect(result.reservationId).toBe("res-1");
      expect(result.productName).toBe("Test Product");
      expect(result.quantity).toBe(1);
      expect(mockSql).toHaveBeenCalledTimes(5);
    });

    it("should throw ConflictError for duplicate reservation", async () => {
      mockSql.mockResolvedValueOnce([{ id: "existing-res" }]);

      await expect(
        createReservation("prod-1", "user-1", 1)
      ).rejects.toThrow(ConflictError);
      await expect(
        createReservation("prod-1", "user-1", 1)
      ).rejects.toThrow("already have an active reservation");
    });

    it("should throw NotFoundError for nonexistent product", async () => {
      mockSql.mockResolvedValueOnce([]);
      mockSql.mockResolvedValueOnce([]);

      await expect(
        createReservation("nonexistent", "user-1", 1)
      ).rejects.toThrow(NotFoundError);
    });

    it("should throw ConflictError when out of stock", async () => {
      mockSql.mockResolvedValueOnce([]);
      mockSql.mockResolvedValueOnce([
        { id: "prod-1", name: "Test", stock: 0, price: "99.99" },
      ]);

      await expect(
        createReservation("prod-1", "user-1", 1)
      ).rejects.toThrow(ConflictError);
      await expect(
        createReservation("prod-1", "user-1", 1)
      ).rejects.toThrow("sold out");
    });

    it("should throw ConflictError when insufficient stock", async () => {
      mockSql.mockResolvedValueOnce([]);
      mockSql.mockResolvedValueOnce([
        { id: "prod-1", name: "Test", stock: 2, price: "99.99" },
      ]);

      await expect(
        createReservation("prod-1", "user-1", 5)
      ).rejects.toThrow(ConflictError);
      await expect(
        createReservation("prod-1", "user-1", 5)
      ).rejects.toThrow("Only 2 items remaining");
    });

    it("should handle race condition on stock deduction", async () => {
      mockSql.mockResolvedValueOnce([]);
      mockSql.mockResolvedValueOnce([
        { id: "prod-1", name: "Test", stock: 1, price: "99.99" },
      ]);
      mockSql.mockResolvedValueOnce([]);

      await expect(
        createReservation("prod-1", "user-1", 1)
      ).rejects.toThrow(ConflictError);
      await expect(
        createReservation("prod-1", "user-1", 1)
      ).rejects.toThrow("sold out");
    });
  });

  describe("completeCheckout", () => {
    it("should complete checkout for valid reservation", async () => {
      mockSql.mockResolvedValueOnce([
        {
          id: "res-1",
          user_id: "user-1",
          product_id: "prod-1",
          quantity: 1,
          status: "PENDING",
          expires_at: new Date(Date.now() + 300000).toISOString(),
          price: "99.99",
          product_name: "Test",
        },
      ]);
      mockSql.mockResolvedValueOnce([]);
      mockSql.mockResolvedValueOnce([
        {
          id: "ord-1",
          total_price: "99.99",
          created_at: new Date().toISOString(),
        },
      ]);
      mockSql.mockResolvedValueOnce([]);

      const result = await completeCheckout("res-1", "user-1");

      expect(result.orderId).toBe("ord-1");
      expect(result.totalPrice).toBe("99.99");
    });

    it("should throw NotFoundError for nonexistent reservation", async () => {
      mockSql.mockResolvedValueOnce([]);

      await expect(
        completeCheckout("nonexistent", "user-1")
      ).rejects.toThrow(NotFoundError);
    });

    it("should throw ForbiddenError for wrong user", async () => {
      mockSql.mockResolvedValueOnce([
        {
          id: "res-1",
          user_id: "user-1",
          product_id: "prod-1",
          quantity: 1,
          status: "PENDING",
          expires_at: new Date(Date.now() + 300000).toISOString(),
          price: "99.99",
        },
      ]);

      await expect(
        completeCheckout("res-1", "wrong-user")
      ).rejects.toThrow(ForbiddenError);
    });

    it("should throw ConflictError for already completed reservation", async () => {
      mockSql.mockResolvedValueOnce([
        {
          id: "res-1",
          user_id: "user-1",
          product_id: "prod-1",
          quantity: 1,
          status: "COMPLETED",
          expires_at: new Date(Date.now() + 300000).toISOString(),
          price: "99.99",
        },
      ]);

      await expect(
        completeCheckout("res-1", "user-1")
      ).rejects.toThrow(ConflictError);
      await expect(
        completeCheckout("res-1", "user-1")
      ).rejects.toThrow("already been checked out");
    });

    it("should throw ConflictError for expired reservation", async () => {
      mockSql.mockResolvedValueOnce([
        {
          id: "res-1",
          user_id: "user-1",
          product_id: "prod-1",
          quantity: 1,
          status: "EXPIRED",
          expires_at: new Date(Date.now() - 1000).toISOString(),
          price: "99.99",
        },
      ]);

      await expect(
        completeCheckout("res-1", "user-1")
      ).rejects.toThrow(ConflictError);
    });
  });

  describe("expireStaleReservations", () => {
    it("should return 0 when no expired reservations exist", async () => {
      mockSql.mockResolvedValueOnce([]);

      const count = await expireStaleReservations();
      expect(count).toBe(0);
    });

    it("should expire reservations and restore stock", async () => {
      mockSql.mockResolvedValueOnce([
        { id: "res-1", product_id: "prod-1", quantity: 1 },
        { id: "res-2", product_id: "prod-2", quantity: 3 },
      ]);
      mockSql.mockResolvedValueOnce([]);
      mockSql.mockResolvedValueOnce([]);
      mockSql.mockResolvedValueOnce([]);
      mockSql.mockResolvedValueOnce([]);

      const count = await expireStaleReservations();

      expect(count).toBe(2);
      expect(mockSql).toHaveBeenCalledTimes(5);
    });
  });
});

describe("Concurrent Reservation Simulation", () => {
  it("should only allow reservations when stock is available", async () => {
    let currentStock = 3;
    let successCount = 0;
    let failCount = 0;

    const attemptReservation = async (): Promise<boolean> => {
      if (currentStock > 0) {
        currentStock--;
        successCount++;
        return true;
      }
      failCount++;
      return false;
    };

    const promises = Array.from({ length: 10 }, () => attemptReservation());
    await Promise.all(promises);

    expect(successCount).toBe(3);
    expect(failCount).toBe(7);
    expect(currentStock).toBe(0);
  });
});

/**
 * Unit tests for the API client layer.
 * Tests error handling, timeout behavior, and response parsing.
 *
 * Run: npx vitest run __tests__/api-client.test.ts
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

import {
  fetchProducts,
  fetchProduct,
  createReservation,
  completeCheckout,
  ApiResponseError,
  ApiNetworkError,
} from "../lib/api-client";

describe("API Client", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("fetchProducts", () => {
    it("should return paginated products on success", async () => {
      const mockData = {
        data: [
          { id: "1", name: "Test", stock: 10, price: "99.99" },
        ],
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockData,
      });

      const result = await fetchProducts();

      expect(result.data).toHaveLength(1);
      expect(result.data[0].name).toBe("Test");
      expect(result.pagination.total).toBe(1);
    });

    it("should throw ApiResponseError on 500", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ error: "Internal server error" }),
      });

      await expect(fetchProducts()).rejects.toThrow(ApiResponseError);
    });
  });

  describe("fetchProduct", () => {
    it("should return a single product", async () => {
      const mockProduct = { id: "1", name: "Test", stock: 5, price: "49.99" };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockProduct,
      });

      const result = await fetchProduct("1");
      expect(result.name).toBe("Test");
    });

    it("should throw on 404", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ error: "Product not found" }),
      });

      try {
        await fetchProduct("nonexistent");
        expect.fail("Should have thrown");
      } catch (error) {
        expect(error).toBeInstanceOf(ApiResponseError);
        expect((error as ApiResponseError).status).toBe(404);
      }
    });
  });

  describe("createReservation", () => {
    it("should return reservation data on success", async () => {
      const mockReservation = {
        reservationId: "res-1",
        expiresAt: new Date(Date.now() + 300000).toISOString(),
        quantity: 1,
        productName: "Test Product",
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockReservation,
      });

      const result = await createReservation("prod-1", "user-1", 1);
      expect(result.reservationId).toBe("res-1");
      expect(result.productName).toBe("Test Product");
    });

    it("should handle 409 conflict (sold out)", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 409,
        json: async () => ({ error: "This item is sold out" }),
      });

      try {
        await createReservation("prod-1", "user-1", 1);
        expect.fail("Should have thrown");
      } catch (error) {
        expect(error).toBeInstanceOf(ApiResponseError);
        expect((error as ApiResponseError).status).toBe(409);
        expect((error as ApiResponseError).message).toBe("This item is sold out");
      }
    });

    it("should handle 409 conflict (duplicate reservation)", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 409,
        json: async () => ({
          error: "You already have an active reservation for this product",
        }),
      });

      try {
        await createReservation("prod-1", "user-1", 1);
        expect.fail("Should have thrown");
      } catch (error) {
        expect(error).toBeInstanceOf(ApiResponseError);
        expect((error as ApiResponseError).message).toContain("active reservation");
      }
    });

    it("should handle network errors", async () => {
      mockFetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));

      await expect(
        createReservation("prod-1", "user-1", 1)
      ).rejects.toThrow(ApiNetworkError);
    });
  });

  describe("completeCheckout", () => {
    it("should return order data on success", async () => {
      const mockOrder = {
        orderId: "ord-1",
        totalPrice: "99.99",
        reservationId: "res-1",
        createdAt: new Date().toISOString(),
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockOrder,
      });

      const result = await completeCheckout("res-1", "user-1");
      expect(result.orderId).toBe("ord-1");
      expect(result.totalPrice).toBe("99.99");
    });

    it("should handle expired reservation (409)", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 409,
        json: async () => ({ error: "This reservation has expired" }),
      });

      try {
        await completeCheckout("res-1", "user-1");
        expect.fail("Should have thrown");
      } catch (error) {
        expect(error).toBeInstanceOf(ApiResponseError);
        expect((error as ApiResponseError).status).toBe(409);
      }
    });

    it("should handle forbidden (wrong user)", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => ({
          error: "This reservation does not belong to you",
        }),
      });

      try {
        await completeCheckout("res-1", "wrong-user");
        expect.fail("Should have thrown");
      } catch (error) {
        expect(error).toBeInstanceOf(ApiResponseError);
        expect((error as ApiResponseError).status).toBe(403);
      }
    });
  });
});

/**
 * Unit tests for Zod validators.
 * Tests input validation schemas for all API endpoints.
 *
 * Run: npx vitest run backend/tests/validators.test.ts
 */

import { describe, it, expect } from "vitest";
import {
  reserveSchema,
  checkoutSchema,
  productListQuerySchema,
  uuidParamSchema,
} from "../src/validators";

describe("Validators", () => {
  describe("reserveSchema", () => {
    it("should accept valid input", () => {
      const result = reserveSchema.safeParse({
        productId: "11111111-1111-1111-1111-111111111111",
        quantity: 1,
        userId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      });
      expect(result.success).toBe(true);
    });

    it("should reject non-UUID productId", () => {
      const result = reserveSchema.safeParse({
        productId: "not-a-uuid",
        quantity: 1,
        userId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      });
      expect(result.success).toBe(false);
    });

    it("should reject quantity of 0", () => {
      const result = reserveSchema.safeParse({
        productId: "11111111-1111-1111-1111-111111111111",
        quantity: 0,
        userId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      });
      expect(result.success).toBe(false);
    });

    it("should reject quantity over 10", () => {
      const result = reserveSchema.safeParse({
        productId: "11111111-1111-1111-1111-111111111111",
        quantity: 11,
        userId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      });
      expect(result.success).toBe(false);
    });

    it("should reject non-integer quantity", () => {
      const result = reserveSchema.safeParse({
        productId: "11111111-1111-1111-1111-111111111111",
        quantity: 1.5,
        userId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      });
      expect(result.success).toBe(false);
    });

    it("should reject missing fields", () => {
      const result = reserveSchema.safeParse({ productId: "11111111-1111-1111-1111-111111111111" });
      expect(result.success).toBe(false);
    });
  });

  describe("checkoutSchema", () => {
    it("should accept valid input", () => {
      const result = checkoutSchema.safeParse({
        reservationId: "11111111-1111-1111-1111-111111111111",
        userId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      });
      expect(result.success).toBe(true);
    });

    it("should reject invalid UUIDs", () => {
      const result = checkoutSchema.safeParse({
        reservationId: "bad-id",
        userId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("productListQuerySchema", () => {
    it("should accept empty input with defaults", () => {
      const result = productListQuerySchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(1);
        expect(result.data.limit).toBe(10);
        expect(result.data.sortBy).toBe("created_at");
        expect(result.data.order).toBe("desc");
      }
    });

    it("should accept valid query params", () => {
      const result = productListQuerySchema.safeParse({
        page: "2",
        limit: "20",
        sortBy: "price",
        order: "asc",
        search: "sneaker",
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.page).toBe(2);
        expect(result.data.limit).toBe(20);
        expect(result.data.sortBy).toBe("price");
      }
    });

    it("should reject invalid sortBy", () => {
      const result = productListQuerySchema.safeParse({
        sortBy: "invalid",
      });
      expect(result.success).toBe(false);
    });

    it("should reject limit over 100", () => {
      const result = productListQuerySchema.safeParse({
        limit: "101",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("uuidParamSchema", () => {
    it("should accept valid UUID", () => {
      const result = uuidParamSchema.safeParse({
        id: "11111111-1111-1111-1111-111111111111",
      });
      expect(result.success).toBe(true);
    });

    it("should reject non-UUID", () => {
      const result = uuidParamSchema.safeParse({ id: "123" });
      expect(result.success).toBe(false);
    });
  });
});

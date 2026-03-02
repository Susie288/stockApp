import { z } from "zod";

export const reserveSchema = z.object({
  productId: z.string().uuid("Invalid product ID format"),
  quantity: z
    .number()
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .max(10, "Maximum 10 items per reservation"),
  userId: z.string().uuid("Invalid user ID format"),
});

export const checkoutSchema = z.object({
  reservationId: z.string().uuid("Invalid reservation ID format"),
  userId: z.string().uuid("Invalid user ID format"),
});

export const productListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  sortBy: z.enum(["created_at", "price", "stock", "name"]).default("created_at"),
  order: z.enum(["asc", "desc"]).default("desc"),
  search: z.string().optional(),
});

export const uuidParamSchema = z.object({
  id: z.string().uuid("Invalid ID format"),
});

export type ReserveInput = z.infer<typeof reserveSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type ProductListQuery = z.infer<typeof productListQuerySchema>;

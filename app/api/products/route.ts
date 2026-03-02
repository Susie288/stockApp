import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { productListQuerySchema } from "@/lib/validators";
import { trackRequest, trackError } from "@/lib/metrics";
import type { Product, PaginatedResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const endpoint = "GET /api/products";
  trackRequest(endpoint);

  try {
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = productListQuerySchema.safeParse(searchParams);

    if (!parsed.success) {
      trackError(endpoint);
      return NextResponse.json(
        {
          error: "Invalid query parameters",
          details: parsed.error.issues.map((i) => i.message).join(", "),
        },
        { status: 400 }
      );
    }

    const { page, limit, sortBy, order, search } = parsed.data;
    const offset = (page - 1) * limit;

    // Count total
    let totalResult;
    if (search) {
      totalResult = await sql`
        SELECT COUNT(*)::int as count FROM products
        WHERE name ILIKE ${"%" + search + "%"} OR description ILIKE ${"%" + search + "%"}
      `;
    } else {
      totalResult = await sql`SELECT COUNT(*)::int as count FROM products`;
    }

    const total = (totalResult[0] as unknown as { count: number }).count;

    // Fetch products with dynamic sort
    // Note: We use conditional queries because parameterized queries
    // can't be used for column names / ORDER BY
    let products;
    if (search) {
      if (sortBy === "created_at" && order === "desc") {
        products = await sql`
          SELECT * FROM products
          WHERE name ILIKE ${"%" + search + "%"} OR description ILIKE ${"%" + search + "%"}
          ORDER BY created_at DESC
          LIMIT ${limit} OFFSET ${offset}
        `;
      } else if (sortBy === "created_at" && order === "asc") {
        products = await sql`
          SELECT * FROM products
          WHERE name ILIKE ${"%" + search + "%"} OR description ILIKE ${"%" + search + "%"}
          ORDER BY created_at ASC
          LIMIT ${limit} OFFSET ${offset}
        `;
      } else if (sortBy === "price" && order === "desc") {
        products = await sql`
          SELECT * FROM products
          WHERE name ILIKE ${"%" + search + "%"} OR description ILIKE ${"%" + search + "%"}
          ORDER BY price DESC
          LIMIT ${limit} OFFSET ${offset}
        `;
      } else if (sortBy === "price" && order === "asc") {
        products = await sql`
          SELECT * FROM products
          WHERE name ILIKE ${"%" + search + "%"} OR description ILIKE ${"%" + search + "%"}
          ORDER BY price ASC
          LIMIT ${limit} OFFSET ${offset}
        `;
      } else if (sortBy === "stock" && order === "desc") {
        products = await sql`
          SELECT * FROM products
          WHERE name ILIKE ${"%" + search + "%"} OR description ILIKE ${"%" + search + "%"}
          ORDER BY stock DESC
          LIMIT ${limit} OFFSET ${offset}
        `;
      } else if (sortBy === "stock" && order === "asc") {
        products = await sql`
          SELECT * FROM products
          WHERE name ILIKE ${"%" + search + "%"} OR description ILIKE ${"%" + search + "%"}
          ORDER BY stock ASC
          LIMIT ${limit} OFFSET ${offset}
        `;
      } else if (sortBy === "name" && order === "desc") {
        products = await sql`
          SELECT * FROM products
          WHERE name ILIKE ${"%" + search + "%"} OR description ILIKE ${"%" + search + "%"}
          ORDER BY name DESC
          LIMIT ${limit} OFFSET ${offset}
        `;
      } else {
        products = await sql`
          SELECT * FROM products
          WHERE name ILIKE ${"%" + search + "%"} OR description ILIKE ${"%" + search + "%"}
          ORDER BY name ASC
          LIMIT ${limit} OFFSET ${offset}
        `;
      }
    } else {
      if (sortBy === "created_at" && order === "desc") {
        products = await sql`SELECT * FROM products ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`;
      } else if (sortBy === "created_at" && order === "asc") {
        products = await sql`SELECT * FROM products ORDER BY created_at ASC LIMIT ${limit} OFFSET ${offset}`;
      } else if (sortBy === "price" && order === "desc") {
        products = await sql`SELECT * FROM products ORDER BY price DESC LIMIT ${limit} OFFSET ${offset}`;
      } else if (sortBy === "price" && order === "asc") {
        products = await sql`SELECT * FROM products ORDER BY price ASC LIMIT ${limit} OFFSET ${offset}`;
      } else if (sortBy === "stock" && order === "desc") {
        products = await sql`SELECT * FROM products ORDER BY stock DESC LIMIT ${limit} OFFSET ${offset}`;
      } else if (sortBy === "stock" && order === "asc") {
        products = await sql`SELECT * FROM products ORDER BY stock ASC LIMIT ${limit} OFFSET ${offset}`;
      } else if (sortBy === "name" && order === "desc") {
        products = await sql`SELECT * FROM products ORDER BY name DESC LIMIT ${limit} OFFSET ${offset}`;
      } else {
        products = await sql`SELECT * FROM products ORDER BY name ASC LIMIT ${limit} OFFSET ${offset}`;
      }
    }

    const response: PaginatedResponse<Product> = {
      data: products as unknown as Product[],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    return NextResponse.json(response, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    trackError(endpoint);
    console.error("Products list error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

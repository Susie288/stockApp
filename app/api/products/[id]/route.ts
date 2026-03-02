import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { uuidParamSchema } from "@/lib/validators";
import { trackRequest, trackError } from "@/lib/metrics";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const endpoint = "GET /api/products/:id";
  trackRequest(endpoint);

  try {
    const { id } = await params;
    const parsed = uuidParamSchema.safeParse({ id });

    if (!parsed.success) {
      trackError(endpoint);
      return NextResponse.json(
        { error: "Invalid product ID format" },
        { status: 400 }
      );
    }

    const products = await sql`
      SELECT * FROM products WHERE id = ${id}
    `;

    if (products.length === 0) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(products[0] as unknown as Product, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    trackError(endpoint);
    console.error("Product detail error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

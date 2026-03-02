import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { uuidParamSchema } from "@/lib/validators";
import { trackRequest, trackError } from "@/lib/metrics";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const endpoint = "GET /api/reservations/:id";
  trackRequest(endpoint);

  try {
    const { id } = await params;
    const parsed = uuidParamSchema.safeParse({ id });

    if (!parsed.success) {
      trackError(endpoint);
      return NextResponse.json(
        { error: "Invalid reservation ID format" },
        { status: 400 }
      );
    }

    const reservations = await sql`
      SELECT r.*, p.name as product_name, p.price as product_price, p.image_url as product_image_url
      FROM reservations r
      JOIN products p ON p.id = r.product_id
      WHERE r.id = ${id}
    `;

    if (reservations.length === 0) {
      return NextResponse.json(
        { error: "Reservation not found" },
        { status: 404 }
      );
    }

    const reservation = reservations[0];

    // Check if expired but not yet marked
    if (
      (reservation as Record<string, unknown>).status === "PENDING" &&
      new Date((reservation as Record<string, unknown>).expires_at as string) < new Date()
    ) {
      await sql`UPDATE reservations SET status = 'EXPIRED' WHERE id = ${id}`;
      (reservation as Record<string, unknown>).status = "EXPIRED";
    }

    return NextResponse.json(reservation, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    trackError(endpoint);
    console.error("Reservation detail error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

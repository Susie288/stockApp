import { NextRequest, NextResponse } from "next/server";
import { expireStaleReservations } from "../services/reservation-service";

/**
 * Background job to expire stale reservations.
 * Can be triggered by:
 * 1. Vercel Cron (vercel.json config)
 * 2. External cron service hitting this endpoint
 * 3. The client-side polling mechanism as a fallback
 */
export async function handleExpireReservations(request: NextRequest) {
  try {
    // Optional: verify cron secret for production
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const expiredCount = await expireStaleReservations();

    return NextResponse.json({
      success: true,
      expiredCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Cron expire error:", error);
    return NextResponse.json(
      { error: "Failed to expire reservations" },
      { status: 500 }
    );
  }
}

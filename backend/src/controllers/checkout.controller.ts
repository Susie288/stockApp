import { NextRequest, NextResponse } from "next/server";
import { checkoutSchema } from "../validators";
import {
  completeCheckout,
  ConflictError,
  NotFoundError,
  ForbiddenError,
} from "../services/reservation-service";
import { trackRequest, trackError } from "../middleware/metrics";
import { checkRateLimit } from "../middleware/rate-limit";

export async function handleCheckout(request: NextRequest) {
  const endpoint = "POST /api/checkout";
  trackRequest(endpoint);

  try {
    // Rate limiting
    const ip = request.headers.get("x-forwarded-for") || "unknown";
    const rateLimit = checkRateLimit(`checkout:${ip}`);
    if (!rateLimit.allowed) {
      trackError(endpoint);
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(
              Math.ceil((rateLimit.resetTime - Date.now()) / 1000)
            ),
          },
        }
      );
    }

    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      trackError(endpoint);
      return NextResponse.json(
        {
          error: "Validation error",
          details: parsed.error.issues.map((i) => i.message).join(", "),
        },
        { status: 400 }
      );
    }

    const { reservationId, userId } = parsed.data;
    const result = await completeCheckout(reservationId, userId);

    return NextResponse.json(
      {
        orderId: result.orderId,
        totalPrice: result.totalPrice,
        reservationId,
        createdAt: result.createdAt,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    if (error instanceof ConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof ForbiddenError) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    trackError(endpoint);
    console.error("Checkout error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { reserveSchema } from "../validators";
import {
  createReservation,
  ConflictError,
  NotFoundError,
} from "../services/reservation-service";
import { trackRequest, trackError } from "../middleware/metrics";
import { checkRateLimit } from "../middleware/rate-limit";

export async function handleReserve(request: NextRequest) {
  const endpoint = "POST /api/reserve";
  trackRequest(endpoint);

  try {
    // Rate limiting
    const ip = request.headers.get("x-forwarded-for") || "unknown";
    const rateLimit = checkRateLimit(`reserve:${ip}`);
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
    const parsed = reserveSchema.safeParse(body);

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

    const { productId, userId, quantity } = parsed.data;
    const result = await createReservation(productId, userId, quantity);

    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof ConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof NotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    trackError(endpoint);
    console.error("Reserve error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import type { HealthResponse } from "@/lib/types";

const startTime = Date.now();

export const dynamic = "force-dynamic";

export async function GET() {
  let dbStatus: "connected" | "disconnected" = "disconnected";

  try {
    await sql`SELECT 1`;
    dbStatus = "connected";
  } catch {
    dbStatus = "disconnected";
  }

  const response: HealthResponse = {
    status: dbStatus === "connected" ? "ok" : "error",
    timestamp: new Date().toISOString(),
    uptime: Math.floor((Date.now() - startTime) / 1000),
    database: dbStatus,
  };

  return NextResponse.json(response, {
    status: dbStatus === "connected" ? 200 : 503,
  });
}

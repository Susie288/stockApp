import { NextResponse } from "next/server";
import { getMetrics } from "../middleware/metrics";

export async function handleMetrics() {
  return NextResponse.json(getMetrics());
}

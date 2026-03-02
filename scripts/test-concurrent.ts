/**
 * Integration test script: Simulates 10 concurrent reservation requests.
 * Run against a live server to verify race condition handling.
 *
 * Usage: npx tsx scripts/test-concurrent.ts
 *
 * Expected behavior:
 * - Only as many reservations as available stock should succeed
 * - All others should receive 409 Conflict
 * - Total successful reservations <= initial stock
 */

const API_URL = process.env.API_URL || "http://localhost:3000";
const PRODUCT_ID = "11111111-1111-1111-1111-111111111111"; // Sneakers
const CONCURRENT_REQUESTS = 10;

// Use both demo users alternately
const USER_IDS = [
  "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "b2c3d4e5-f6a7-8901-bcde-f12345678901",
];

interface ReservationResult {
  index: number;
  userId: string;
  success: boolean;
  status: number;
  data: Record<string, unknown>;
  duration: number;
}

async function makeReservation(index: number): Promise<ReservationResult> {
  const userId = USER_IDS[index % USER_IDS.length];
  const start = Date.now();

  try {
    const response = await fetch(`${API_URL}/api/reserve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: PRODUCT_ID,
        quantity: 1,
        userId,
      }),
    });

    const data = await response.json();
    const duration = Date.now() - start;

    return {
      index,
      userId: userId.slice(0, 8),
      success: response.ok,
      status: response.status,
      data,
      duration,
    };
  } catch (error) {
    return {
      index,
      userId: userId.slice(0, 8),
      success: false,
      status: 0,
      data: { error: (error as Error).message },
      duration: Date.now() - start,
    };
  }
}

async function main() {
  console.log("=== Concurrent Reservation Test ===");
  console.log(`API: ${API_URL}`);
  console.log(`Product: ${PRODUCT_ID}`);
  console.log(`Concurrent requests: ${CONCURRENT_REQUESTS}`);
  console.log("");

  // Check initial stock
  const productRes = await fetch(
    `${API_URL}/api/products/${PRODUCT_ID}`
  );
  const product = await productRes.json();
  console.log(`Initial stock: ${product.stock}`);
  console.log("");

  // Fire all requests concurrently
  console.log(`Firing ${CONCURRENT_REQUESTS} concurrent requests...`);
  const start = Date.now();

  const promises = Array.from({ length: CONCURRENT_REQUESTS }, (_, i) =>
    makeReservation(i)
  );
  const results = await Promise.all(promises);

  const totalDuration = Date.now() - start;

  // Report results
  console.log("\n--- Results ---");
  const successes = results.filter((r) => r.success);
  const failures = results.filter((r) => !r.success);

  for (const r of results) {
    const status = r.success ? "SUCCESS" : "FAILED ";
    console.log(
      `  [${status}] Request #${r.index} | User: ${r.userId}... | HTTP ${r.status} | ${r.duration}ms`
    );
    if (!r.success) {
      console.log(`           Reason: ${(r.data as Record<string, unknown>).error}`);
    }
  }

  console.log("\n--- Summary ---");
  console.log(`  Total requests:  ${CONCURRENT_REQUESTS}`);
  console.log(`  Successful:      ${successes.length}`);
  console.log(`  Failed:          ${failures.length}`);
  console.log(`  Total duration:  ${totalDuration}ms`);

  // Verify stock
  const afterRes = await fetch(`${API_URL}/api/products/${PRODUCT_ID}`);
  const afterProduct = await afterRes.json();
  console.log(`  Stock before:    ${product.stock}`);
  console.log(`  Stock after:     ${afterProduct.stock}`);
  console.log(
    `  Stock deducted:  ${product.stock - afterProduct.stock}`
  );

  // Validation
  const stockDeducted = product.stock - afterProduct.stock;
  if (stockDeducted === successes.length) {
    console.log(
      "\n  PASS: Stock deducted matches successful reservations"
    );
  } else {
    console.log(
      "\n  FAIL: Stock mismatch! Possible race condition detected."
    );
  }

  if (afterProduct.stock >= 0) {
    console.log("  PASS: Stock never went negative");
  } else {
    console.log("  FAIL: Stock is negative! Critical bug.");
  }
}

main().catch(console.error);

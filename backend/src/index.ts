/**
 * Express server entry point for standalone deployment.
 *
 * In the v0/Vercel environment, the Next.js API routes act as thin
 * wrappers that delegate to controllers in this backend package.
 *
 * For standalone deployment outside of Next.js, install express and
 * uncomment the server below.
 */

// import express from "express";
// import cors from "cors";
//
// const app = express();
// app.use(cors());
// app.use(express.json());
//
// // Wire up routes
// import { handleReserve } from "./controllers/reserve.controller";
// import { handleCheckout } from "./controllers/checkout.controller";
// import { handleListProducts, handleGetProduct } from "./controllers/products.controller";
// import { handleGetReservation } from "./controllers/reservations.controller";
// import { handleHealth } from "./controllers/health.controller";
// import { handleMetrics } from "./controllers/metrics.controller";
// import { handleExpireReservations } from "./jobs/expire-reservations";
//
// // Note: For a standalone Express server, you'd adapt the controllers
// // to use (req, res) instead of (NextRequest) => NextResponse.
//
// const PORT = process.env.PORT || 4000;
// app.listen(PORT, () => {
//   console.log(`Backend server running on port ${PORT}`);
// });

export * from "./routes";
export * from "./types";
export * from "./validators";
export { expireStaleReservations } from "./services/reservation-service";

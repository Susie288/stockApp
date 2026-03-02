/**
 * Route registry - maps endpoints to controllers.
 * The Next.js API routes delegate to these controllers.
 *
 * In a standalone Express deployment, you'd wire these up as:
 *   app.post('/api/reserve', handleReserve);
 *   app.post('/api/checkout', handleCheckout);
 *   app.get('/api/products', handleListProducts);
 *   app.get('/api/products/:id', handleGetProduct);
 *   app.get('/api/reservations/:id', handleGetReservation);
 *   app.get('/api/health', handleHealth);
 *   app.get('/api/metrics', handleMetrics);
 */

export { handleReserve } from "../controllers/reserve.controller";
export { handleCheckout } from "../controllers/checkout.controller";
export { handleListProducts, handleGetProduct } from "../controllers/products.controller";
export { handleGetReservation } from "../controllers/reservations.controller";
export { handleHealth } from "../controllers/health.controller";
export { handleMetrics } from "../controllers/metrics.controller";

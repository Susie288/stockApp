// ---- Enums ----
export type ReservationStatus = "PENDING" | "COMPLETED" | "EXPIRED";
export type InventoryChangeType = "RESERVED" | "RESTORED" | "SOLD";

// ---- Database Models ----
export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  image_url: string;
  stock: number;
  price: string; // NUMERIC comes back as string from pg
  created_at: string;
}

export interface Reservation {
  id: string;
  user_id: string;
  product_id: string;
  quantity: number;
  status: ReservationStatus;
  expires_at: string;
  created_at: string;
}

export interface Order {
  id: string;
  user_id: string;
  reservation_id: string;
  total_price: string;
  created_at: string;
}

export interface InventoryLog {
  id: string;
  product_id: string;
  change_type: InventoryChangeType;
  quantity: number;
  reason: string;
  created_at: string;
}

// ---- API Request/Response Types ----
export interface ReserveRequest {
  productId: string;
  quantity: number;
  userId: string;
}

export interface CheckoutRequest {
  reservationId: string;
  userId: string;
}

export interface ReserveResponse {
  reservationId: string;
  expiresAt: string;
  quantity: number;
  productName: string;
}

export interface CheckoutResponse {
  orderId: string;
  totalPrice: string;
  reservationId: string;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiError {
  error: string;
  details?: string;
}

export interface HealthResponse {
  status: "ok" | "error";
  timestamp: string;
  uptime: number;
  database: "connected" | "disconnected";
}

export interface MetricsResponse {
  totalRequests: number;
  totalErrors: number;
  uptime: number;
  timestamp: string;
}

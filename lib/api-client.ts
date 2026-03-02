"use client";

import type {
  Product,
  ReserveResponse,
  CheckoutResponse,
  PaginatedResponse,
  ApiError,
} from "@/lib/types";

const API_BASE = "/api";
const TIMEOUT_MS = 10_000;

class ApiTimeoutError extends Error {
  constructor() {
    super("Request timed out. Please try again.");
    this.name = "ApiTimeoutError";
  }
}

class ApiNetworkError extends Error {
  constructor() {
    super("Network error. Please check your connection.");
    this.name = "ApiNetworkError";
  }
}

class ApiResponseError extends Error {
  status: number;
  details?: string;

  constructor(status: number, message: string, details?: string) {
    super(message);
    this.name = "ApiResponseError";
    this.status = status;
    this.details = details;
  }
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiTimeoutError();
    }
    throw new ApiNetworkError();
  } finally {
    clearTimeout(timeout);
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json();

  if (!response.ok) {
    const apiError = data as ApiError;
    throw new ApiResponseError(
      response.status,
      apiError.error || "An unexpected error occurred",
      apiError.details
    );
  }

  return data as T;
}

// ---- Products ----

export async function fetchProducts(params?: {
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: string;
  search?: string;
}): Promise<PaginatedResponse<Product>> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.sortBy) searchParams.set("sortBy", params.sortBy);
  if (params?.order) searchParams.set("order", params.order);
  if (params?.search) searchParams.set("search", params.search);

  const url = `${API_BASE}/products${searchParams.toString() ? `?${searchParams}` : ""}`;
  const response = await fetchWithTimeout(url);
  return handleResponse<PaginatedResponse<Product>>(response);
}

export async function fetchProduct(id: string): Promise<Product> {
  const response = await fetchWithTimeout(`${API_BASE}/products/${id}`);
  return handleResponse<Product>(response);
}

// ---- Reservations ----

export async function createReservation(
  productId: string,
  userId: string,
  quantity: number
): Promise<ReserveResponse> {
  const response = await fetchWithTimeout(`${API_BASE}/reserve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId, userId, quantity }),
  });
  return handleResponse<ReserveResponse>(response);
}

export async function fetchReservation(
  id: string
): Promise<Record<string, unknown>> {
  const response = await fetchWithTimeout(`${API_BASE}/reservations/${id}`);
  return handleResponse<Record<string, unknown>>(response);
}

// ---- Checkout ----

export async function completeCheckout(
  reservationId: string,
  userId: string
): Promise<CheckoutResponse> {
  const response = await fetchWithTimeout(`${API_BASE}/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reservationId, userId }),
  });
  return handleResponse<CheckoutResponse>(response);
}

// ---- Health ----

export async function fetchHealth(): Promise<Record<string, unknown>> {
  const response = await fetchWithTimeout(`${API_BASE}/health`);
  return handleResponse<Record<string, unknown>>(response);
}

export { ApiTimeoutError, ApiNetworkError, ApiResponseError };

"use client";

import useSWR from "swr";
import { fetchProducts, fetchProduct } from "@/lib/api-client";
import type { Product, PaginatedResponse } from "@/lib/types";

export function useProducts() {
  const { data, error, isLoading, mutate } = useSWR<PaginatedResponse<Product>>(
    "products",
    () => fetchProducts({ limit: 10 }),
    {
      refreshInterval: 5000, // Poll every 5 seconds for live stock
      revalidateOnFocus: true,
      dedupingInterval: 2000,
    }
  );

  return {
    products: data?.data ?? [],
    pagination: data?.pagination,
    isLoading,
    error,
    mutate,
  };
}

export function useProduct(id: string | null) {
  const { data, error, isLoading, mutate } = useSWR<Product>(
    id ? `product-${id}` : null,
    () => fetchProduct(id!),
    {
      refreshInterval: 5000,
      revalidateOnFocus: true,
      dedupingInterval: 2000,
    }
  );

  return {
    product: data ?? null,
    isLoading,
    error,
    mutate,
  };
}

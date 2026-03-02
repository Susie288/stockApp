"use client";

import { useState, useCallback, useEffect } from "react";
import { useProducts } from "@/hooks/use-product";
import { ProductCard } from "./product-card";
import { UserSelector } from "./user-selector";
import { DropHeader } from "./drop-header";
import { Loader2, WifiOff } from "lucide-react";

const DEFAULT_USER_ID = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";

export function DropPage() {
  const { products, isLoading, error, mutate } = useProducts();
  const [userId, setUserId] = useState(DEFAULT_USER_ID);

  const handleStockChange = useCallback(() => {
    mutate();
  }, [mutate]);

  // Trigger cron cleanup on page load and every 60s
  useEffect(() => {
    const runCron = () => {
      fetch("/api/cron/expire-reservations").catch(() => {
        // Silently fail - cron is best-effort from client
      });
    };

    runCron();
    const interval = setInterval(runCron, 60_000);
    return () => clearInterval(interval);
  }, []);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm uppercase tracking-wider text-muted-foreground">
            Loading drop...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4 text-center">
          <WifiOff className="h-8 w-8 text-destructive-foreground" />
          <div>
            <p className="text-sm font-semibold text-foreground">
              Failed to load products
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Please check your connection and try again.
            </p>
          </div>
          <button
            onClick={() => mutate()}
            className="rounded-lg bg-foreground px-4 py-2 text-xs font-semibold uppercase tracking-wider text-background transition-all hover:opacity-90"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-4">
        <DropHeader />

        <div className="mb-8 flex justify-center">
          <UserSelector currentUserId={userId} onUserChange={setUserId} />
        </div>

        <div className="grid gap-6 pb-16 md:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              userId={userId}
              onStockChange={handleStockChange}
            />
          ))}
        </div>

        <footer className="border-t border-border pb-8 pt-6 text-center">
          <p className="text-xs text-muted-foreground">
            Stock refreshes automatically every 5 seconds. Reservations expire
            after 5 minutes.
          </p>
        </footer>
      </div>
    </div>
  );
}

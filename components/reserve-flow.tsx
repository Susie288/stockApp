"use client";

import { useCallback } from "react";
import type { Product } from "@/lib/types";
import { useReservation } from "@/hooks/use-reservation";
import { CountdownTimer } from "./countdown-timer";
import { Loader2, ShoppingBag, Check, RotateCcw, AlertCircle } from "lucide-react";

interface ReserveFlowProps {
  product: Product;
  userId: string;
  onStockChange: () => void;
}

export function ReserveFlow({ product, userId, onStockChange }: ReserveFlowProps) {
  const { state, reserve, checkout, expire, reset } = useReservation();

  const handleReserve = useCallback(async () => {
    const result = await reserve(product.id, userId, 1);
    if (result) {
      onStockChange();
    }
  }, [product.id, userId, reserve, onStockChange]);

  const handleCheckout = useCallback(async () => {
    if (state.phase !== "reserved") return;
    const result = await checkout(state.data.reservationId, userId);
    if (result) {
      onStockChange();
    }
  }, [state, userId, checkout, onStockChange]);

  const handleExpire = useCallback(() => {
    expire();
    onStockChange();
  }, [expire, onStockChange]);

  const handleReset = useCallback(() => {
    reset();
    onStockChange();
  }, [reset, onStockChange]);

  // Idle state - show reserve button
  if (state.phase === "idle") {
    return (
      <button
        onClick={handleReserve}
        disabled={product.stock === 0}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-foreground px-4 py-3 text-sm font-semibold uppercase tracking-wider text-background transition-all hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ShoppingBag className="h-4 w-4" />
        {product.stock === 0 ? "Sold Out" : "Reserve Now"}
      </button>
    );
  }

  // Reserving state - loading
  if (state.phase === "reserving") {
    return (
      <button
        disabled
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-foreground px-4 py-3 text-sm font-semibold uppercase tracking-wider text-background opacity-80"
      >
        <Loader2 className="h-4 w-4 animate-spin" />
        Reserving...
      </button>
    );
  }

  // Reserved state - show countdown + checkout
  if (state.phase === "reserved") {
    return (
      <div className="flex flex-col gap-3">
        <CountdownTimer expiresAt={state.data.expiresAt} onExpire={handleExpire} />
        <button
          onClick={handleCheckout}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[oklch(0.65_0.15_155)] px-4 py-3 text-sm font-semibold uppercase tracking-wider text-[oklch(0.98_0_0)] transition-all hover:opacity-90"
        >
          <Check className="h-4 w-4" />
          Complete Checkout - GH&#8373;{(parseFloat(product.price) * state.data.quantity).toFixed(2)}
        </button>
      </div>
    );
  }

  // Checking out - loading
  if (state.phase === "checking-out") {
    return (
      <button
        disabled
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-[oklch(0.65_0.15_155)] px-4 py-3 text-sm font-semibold uppercase tracking-wider text-[oklch(0.98_0_0)] opacity-80"
      >
        <Loader2 className="h-4 w-4 animate-spin" />
        Processing...
      </button>
    );
  }

  // Completed state
  if (state.phase === "completed") {
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-[oklch(0.65_0.15_155)]/30 bg-[oklch(0.65_0.15_155)]/10 p-4">
        <div className="flex items-center gap-2">
          <Check className="h-5 w-5 text-[oklch(0.65_0.15_155)]" />
          <p className="text-sm font-semibold text-[oklch(0.65_0.15_155)]">
            Order Confirmed
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          Order #{state.data.orderId.slice(0, 8)} - GH&#8373;{state.data.totalPrice}
        </p>
      </div>
    );
  }

  // Expired state
  if (state.phase === "expired") {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3">
          <AlertCircle className="h-4 w-4 text-destructive-foreground" />
          <p className="text-xs text-destructive-foreground">
            Reservation expired. Stock has been released.
          </p>
        </div>
        <button
          onClick={handleReset}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm font-semibold uppercase tracking-wider text-foreground transition-all hover:bg-accent"
        >
          <RotateCcw className="h-4 w-4" />
          Try Again
        </button>
      </div>
    );
  }

  // Error state
  if (state.phase === "error") {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3">
          <AlertCircle className="h-4 w-4 text-destructive-foreground" />
          <p className="text-xs text-destructive-foreground">{state.message}</p>
        </div>
        {state.retryable && (
          <button
            onClick={handleReset}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm font-semibold uppercase tracking-wider text-foreground transition-all hover:bg-accent"
          >
            <RotateCcw className="h-4 w-4" />
            Try Again
          </button>
        )}
      </div>
    );
  }

  return null;
}

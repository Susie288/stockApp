"use client";

import { useState, useCallback } from "react";
import {
  createReservation,
  completeCheckout,
  ApiResponseError,
} from "@/lib/api-client";
import type { ReserveResponse, CheckoutResponse } from "@/lib/types";

type ReservationState =
  | { phase: "idle" }
  | { phase: "reserving" }
  | { phase: "reserved"; data: ReserveResponse }
  | { phase: "checking-out" }
  | { phase: "completed"; data: CheckoutResponse }
  | { phase: "expired" }
  | { phase: "error"; message: string; retryable: boolean };

export function useReservation() {
  const [state, setState] = useState<ReservationState>({ phase: "idle" });

  const reserve = useCallback(
    async (productId: string, userId: string, quantity: number) => {
      // Prevent double-clicks
      if (state.phase === "reserving" || state.phase === "reserved") return;

      setState({ phase: "reserving" });

      try {
        const result = await createReservation(productId, userId, quantity);
        setState({ phase: "reserved", data: result });
        return result;
      } catch (error: unknown) {
        if (error instanceof ApiResponseError) {
          const retryable = error.status >= 500 || error.status === 429;
          setState({
            phase: "error",
            message: error.message,
            retryable,
          });
        } else if (error instanceof Error) {
          setState({
            phase: "error",
            message: error.message,
            retryable: true,
          });
        }
        return null;
      }
    },
    [state.phase]
  );

  const checkout = useCallback(
    async (reservationId: string, userId: string) => {
      if (state.phase === "checking-out") return;

      setState({ phase: "checking-out" });

      try {
        const result = await completeCheckout(reservationId, userId);
        setState({ phase: "completed", data: result });
        return result;
      } catch (error: unknown) {
        if (error instanceof ApiResponseError) {
          if (error.status === 409 && error.message.includes("expired")) {
            setState({ phase: "expired" });
          } else {
            setState({
              phase: "error",
              message: error.message,
              retryable: error.status >= 500,
            });
          }
        } else if (error instanceof Error) {
          setState({
            phase: "error",
            message: error.message,
            retryable: true,
          });
        }
        return null;
      }
    },
    [state.phase]
  );

  const expire = useCallback(() => {
    setState({ phase: "expired" });
  }, []);

  const reset = useCallback(() => {
    setState({ phase: "idle" });
  }, []);

  return { state, reserve, checkout, expire, reset };
}

"use client";

import { useState, useEffect, useCallback, useRef } from "react";

interface UseCountdownReturn {
  timeLeft: number; // seconds remaining
  minutes: number;
  seconds: number;
  isExpired: boolean;
  isRunning: boolean;
  formatted: string;
  start: (expiresAt: string) => void;
  reset: () => void;
}

export function useCountdown(): UseCountdownReturn {
  const [targetTime, setTargetTime] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const cleanup = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const start = useCallback(
    (expiresAt: string) => {
      cleanup();
      const target = new Date(expiresAt).getTime();
      setTargetTime(target);

      const remaining = Math.max(
        0,
        Math.floor((target - Date.now()) / 1000)
      );
      setTimeLeft(remaining);
      setIsRunning(remaining > 0);
    },
    [cleanup]
  );

  const reset = useCallback(() => {
    cleanup();
    setTargetTime(null);
    setTimeLeft(0);
    setIsRunning(false);
  }, [cleanup]);

  useEffect(() => {
    if (!targetTime || !isRunning) return;

    intervalRef.current = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.floor((targetTime - Date.now()) / 1000)
      );
      setTimeLeft(remaining);

      if (remaining <= 0) {
        setIsRunning(false);
        cleanup();
      }
    }, 1000);

    return cleanup;
  }, [targetTime, isRunning, cleanup]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formatted = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  return {
    timeLeft,
    minutes,
    seconds,
    isExpired: targetTime !== null && timeLeft <= 0,
    isRunning,
    formatted,
    start,
    reset,
  };
}

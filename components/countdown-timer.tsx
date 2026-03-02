"use client";

import { useEffect } from "react";
import { useCountdown } from "@/hooks/use-countdown";
import { Clock, AlertTriangle } from "lucide-react";

interface CountdownTimerProps {
  expiresAt: string;
  onExpire: () => void;
}

export function CountdownTimer({ expiresAt, onExpire }: CountdownTimerProps) {
  const { formatted, isExpired, isRunning, timeLeft, start } = useCountdown();

  useEffect(() => {
    start(expiresAt);
  }, [expiresAt, start]);

  useEffect(() => {
    if (isExpired) {
      onExpire();
    }
  }, [isExpired, onExpire]);

  if (isExpired) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3">
        <AlertTriangle className="h-5 w-5 text-destructive-foreground" />
        <div>
          <p className="text-sm font-semibold text-destructive-foreground">
            Reservation Expired
          </p>
          <p className="text-xs text-muted-foreground">
            Your hold has been released. Try again.
          </p>
        </div>
      </div>
    );
  }

  const isUrgent = timeLeft <= 60;

  return (
    <div
      className={`flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors ${
        isUrgent
          ? "border-[oklch(0.7_0.15_85)]/30 bg-[oklch(0.7_0.15_85)]/10"
          : "border-border bg-card"
      }`}
    >
      <Clock
        className={`h-5 w-5 ${
          isUrgent
            ? "animate-pulse text-[oklch(0.7_0.15_85)]"
            : "text-muted-foreground"
        }`}
      />
      <div className="flex-1">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">
          Reservation expires in
        </p>
        <p
          className={`font-mono text-2xl font-bold tracking-widest ${
            isUrgent ? "text-[oklch(0.7_0.15_85)]" : "text-foreground"
          } ${isRunning && isUrgent ? "animate-pulse" : ""}`}
        >
          {formatted}
        </p>
      </div>
    </div>
  );
}

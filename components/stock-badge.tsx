"use client";

interface StockBadgeProps {
  stock: number;
}

export function StockBadge({ stock }: StockBadgeProps) {
  if (stock === 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-destructive-foreground">
        <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
        Sold Out
      </span>
    );
  }

  if (stock <= 10) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[oklch(0.85_0.15_85)]/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[oklch(0.7_0.15_85)]">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[oklch(0.7_0.15_85)]" />
        {stock} Left
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[oklch(0.85_0.15_155)]/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[oklch(0.65_0.15_155)]">
      <span className="h-1.5 w-1.5 rounded-full bg-[oklch(0.65_0.15_155)]" />
      {stock} Available
    </span>
  );
}

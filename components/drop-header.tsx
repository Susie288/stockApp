"use client";

import { Zap } from "lucide-react";

export function DropHeader() {
  return (
    <header className="flex flex-col items-center gap-4 py-12 text-center">
      <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[oklch(0.65_0.15_155)] opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[oklch(0.65_0.15_155)]" />
        </span>
        <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
          Live Drop
        </span>
      </div>

      <div className="flex items-center gap-3">
        <Zap className="h-8 w-8 text-foreground" />
        <h1 className="text-balance text-4xl font-black uppercase tracking-tight text-foreground md:text-5xl">
          Limited Stock Drop
        </h1>
      </div>

      <p className="max-w-lg text-pretty text-sm leading-relaxed text-muted-foreground">
        Exclusive items with extremely limited quantities. Reserve your item to
        hold it for 5 minutes. Stock updates live every 5 seconds.
      </p>
    </header>
  );
}

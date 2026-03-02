"use client";

import Image from "next/image";
import type { Product } from "@/lib/types";
import { StockBadge } from "./stock-badge";
import { ReserveFlow } from "./reserve-flow";

interface ProductCardProps {
  product: Product;
  userId: string;
  onStockChange: () => void;
}

const productImages: Record<string, string> = {
  "limited hoodie drop": "/images/hoodie.jpg",
  "limited sneaker drop": "/images/sneakers.jpg",
  "limited wrist watch drop": "/images/watch.jpg",
};

export function ProductCard({ product, userId, onStockChange }: ProductCardProps) {
  const image = productImages[product.name.toLowerCase()] ?? product.image_url ?? null;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-muted-foreground/20">
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-secondary">
        {image ? (
          <Image
            src={image}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            No Image
          </div>
        )}
        <div className="absolute left-3 top-3">
          <StockBadge stock={product.stock} />
        </div>
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex-1">
          <h2 className="text-lg font-bold uppercase tracking-tight text-foreground">
            {product.name}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground line-clamp-2">
            {product.description}
          </p>
        </div>

        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              Price
            </p>
            <p className="text-2xl font-bold tabular-nums text-foreground">
              GH&#8373;{parseFloat(product.price).toFixed(2)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">
              Remaining
            </p>
            <p className="text-2xl font-bold tabular-nums text-foreground">
              {product.stock}
            </p>
          </div>
        </div>

        <ReserveFlow
          product={product}
          userId={userId}
          onStockChange={onStockChange}
        />
      </div>
    </article>
  );
}
import { Link } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProductImage } from "./ProductImage";
import { useCart } from "@/lib/cart";
import { formatGEL } from "@/lib/cart-utils";
import { medicineSubtitle } from "@/lib/catalog-utils";
import type { Product } from "@/lib/types";

export function ProductCard({ p }: { p: Product }) {
  const { add } = useCart();
  const out = p.stock <= 0;
  const subtitle = medicineSubtitle(p);
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md">
      <Link to={`/product/${p.slug}`} className="relative block">
        <ProductImage src={p.image_url} alt={p.name} className={`aspect-square w-full ${out ? "opacity-50" : ""}`} />
        <div className="absolute top-2 left-2 flex gap-1">
          {p.requires_prescription && <Badge variant="destructive">Rx</Badge>}
          {out && <Badge variant="secondary">Out of stock</Badge>}
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <Link to={`/product/${p.slug}`} className="line-clamp-2 font-medium hover:text-primary">
          {p.name}
        </Link>
        {subtitle && <p className="line-clamp-2 text-sm text-muted-foreground">{subtitle}</p>}
        <p className={`text-xs ${out ? "text-destructive" : "text-muted-foreground"}`}>{out ? "Out of stock" : `In stock: ${p.stock}`}</p>
        <div className="mt-auto flex items-center justify-between gap-2">
          <span className="text-lg font-semibold text-primary">{formatGEL(p.price)}</span>
          <Button
            size="sm"
            disabled={out}
            aria-label={`Add ${p.name} to cart`}
            onClick={() => {
              add({ product_id: p.id, slug: p.slug, name: p.name, price: Number(p.price), image_url: p.image_url, stock: p.stock, quantity: 1 });
              toast.success(`${p.name} added to cart`);
            }}
          >
            <ShoppingCart className="size-4" />
          </Button>
        </div>
      </div>
    </article>
  );
}

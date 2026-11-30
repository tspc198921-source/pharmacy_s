import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Minus, Plus, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductImage } from "@/components/ProductImage";
import { useCart } from "@/lib/cart";
import { formatGEL } from "@/lib/cart-utils";
import { supabase } from "@/lib/supabase";
import type { Product } from "@/lib/types";

export default function ProductPage() {
  const { slug } = useParams();
  const { add } = useCart();
  const [p, setP] = useState<Product | null | undefined>(undefined);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setP(undefined);
    supabase.from("products").select("*").eq("slug", slug ?? "").eq("is_active", true).maybeSingle()
      .then(({ data, error }) => {
        if (error) toast.error("Could not load product", { description: error.message });
        setP((data as Product) ?? null);
      });
  }, [slug]);

  if (p === undefined)
    return (
      <div className="grid gap-8 md:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-xl" />
        <div className="space-y-4"><Skeleton className="h-8 w-2/3" /><Skeleton className="h-6 w-1/4" /><Skeleton className="h-24 w-full" /></div>
      </div>
    );
  if (p === null)
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-semibold">Product not found</h1>
        <Button asChild className="mt-4"><Link to="/">Back to catalog</Link></Button>
      </div>
    );

  const out = p.stock <= 0;
  return (
    <div className="space-y-6">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="size-4" /> Back to catalog
      </Link>
      <div className="grid gap-8 md:grid-cols-2">
        <ProductImage src={p.image_url} alt={p.name} className="aspect-square w-full rounded-xl border" />
        <div className="space-y-4">
          <div className="flex gap-2">
            {p.requires_prescription && <Badge variant="destructive">Rx — prescription required</Badge>}
          </div>
          <h1 className="text-3xl font-bold">{p.name}</h1>
          <p className="text-3xl font-semibold text-primary">{formatGEL(p.price)}</p>
          <p className={out ? "text-destructive" : "text-muted-foreground"}>{out ? "Out of stock" : `${p.stock} in stock`}</p>
          {p.description && <p className="leading-relaxed whitespace-pre-line">{p.description}</p>}
          {!out && (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="flex items-center rounded-md border" role="group" aria-label="Quantity">
                <Button variant="ghost" size="icon" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus className="size-4" /></Button>
                <span className="w-10 text-center" aria-live="polite">{qty}</span>
                <Button variant="ghost" size="icon" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(p.stock, q + 1))}><Plus className="size-4" /></Button>
              </div>
              <Button size="lg" onClick={() => {
                add({ product_id: p.id, slug: p.slug, name: p.name, price: Number(p.price), image_url: p.image_url, stock: p.stock, quantity: qty });
                toast.success(`${qty} × ${p.name} added to cart`);
              }}>
                <ShoppingCart className="size-4" /> Add to cart
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

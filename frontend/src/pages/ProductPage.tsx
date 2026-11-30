import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Info, Minus, Plus, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductImage } from "@/components/ProductImage";
import { useCart } from "@/lib/cart";
import { formatGEL } from "@/lib/cart-utils";
import { medicineSubtitle } from "@/lib/catalog-utils";
import { supabase } from "@/lib/supabase";
import type { Category, Product } from "@/lib/types";

const PRODUCT_COLUMNS =
  "id,category_id,name,slug,description,price,stock,image_url,requires_prescription,is_active," +
  "active_ingredient,strength,dosage_form,pack_size,indications,dosage,side_effects,contraindications,storage," +
  "image_credit,image_source";

const SECTIONS: { key: keyof Product; title: string }[] = [
  { key: "indications", title: "What it is used for" },
  { key: "dosage", title: "Dosage & administration" },
  { key: "side_effects", title: "Side effects" },
  { key: "contraindications", title: "Contraindications" },
  { key: "storage", title: "Storage" },
];

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export default function ProductPage() {
  const { slug } = useParams();
  const { add } = useCart();
  const [p, setP] = useState<Product | null | undefined>(undefined);
  const [category, setCategory] = useState<Category | null>(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let cancelled = false;
    setP(undefined);
    setCategory(null);
    setQty(1);
    (async () => {
      const { data, error } = await supabase.from("products").select(PRODUCT_COLUMNS).eq("slug", slug ?? "").eq("is_active", true).maybeSingle();
      if (cancelled) return;
      if (error) toast.error("Could not load product", { description: error.message });
      const product = (data as unknown as Product) ?? null;
      setP(product);
      if (product?.category_id != null) {
        const { data: cat } = await supabase.from("categories").select("id,name,slug").eq("id", product.category_id).maybeSingle();
        if (!cancelled) setCategory((cat as Category) ?? null);
      }
    })();
    return () => {
      cancelled = true;
    };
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
  const subtitle = medicineSubtitle(p);
  const facts = [
    { label: "Dosage form", value: text(p.dosage_form) },
    { label: "Pack size", value: text(p.pack_size) },
  ].filter((f) => f.value);
  const sections = SECTIONS.map((s) => ({ ...s, value: text(p[s.key]) })).filter((s) => s.value);
  const description = text(p.description);

  return (
    <div className="space-y-8">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="size-4" /> Back to catalog
      </Link>

      <div className="grid gap-6 md:grid-cols-2 md:gap-10">
        <figure className="space-y-1">
          <ProductImage src={p.image_url} alt={p.name} className="aspect-square w-full rounded-2xl border" />
          {p.image_url && text(p.image_credit) && (
            <figcaption className="text-xs text-muted-foreground">
              {p.image_source ? (
                <a href={p.image_source} target="_blank" rel="noreferrer noopener" className="hover:underline">
                  {text(p.image_credit)}
                </a>
              ) : (
                text(p.image_credit)
              )}
            </figcaption>
          )}
        </figure>

        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {category && (
              <Link to={`/?category=${encodeURIComponent(category.slug)}`}>
                <Badge variant="secondary">{category.name}</Badge>
              </Link>
            )}
            {p.requires_prescription && <Badge variant="destructive">Rx – prescription required</Badge>}
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-bold sm:text-3xl">{p.name}</h1>
            {subtitle && <p className="text-lg text-muted-foreground">{subtitle}</p>}
          </div>

          {facts.length > 0 && (
            <dl className="grid grid-cols-2 gap-3">
              {facts.map((f) => (
                <div key={f.label} className="rounded-lg border bg-secondary/40 p-3">
                  <dt className="text-xs uppercase tracking-wide text-muted-foreground">{f.label}</dt>
                  <dd className="mt-1 font-medium">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t pt-5">
            <p className="text-3xl font-semibold text-primary">{formatGEL(p.price)}</p>
            <p className={`text-sm font-medium ${out ? "text-destructive" : "text-muted-foreground"}`}>
              {out ? "Out of stock" : `In stock: ${p.stock}`}
            </p>
          </div>

          {!out && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-md border" role="group" aria-label="Quantity">
                <Button variant="ghost" size="icon" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus className="size-4" /></Button>
                <span className="w-10 text-center" aria-live="polite">{qty}</span>
                <Button variant="ghost" size="icon" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(p.stock, q + 1))}><Plus className="size-4" /></Button>
              </div>
              <Button size="lg" className="flex-1 sm:flex-none" onClick={() => {
                add({ product_id: p.id, slug: p.slug, name: p.name, price: Number(p.price), image_url: p.image_url, stock: p.stock, quantity: qty });
                toast.success(`${qty} × ${p.name} added to cart`);
              }}>
                <ShoppingCart className="size-4" /> Add to cart
              </Button>
            </div>
          )}
        </div>
      </div>

      {description && (
        <section aria-labelledby="about-heading" className="max-w-3xl space-y-2">
          <h2 id="about-heading" className="text-xl font-semibold">About this medicine</h2>
          <p className="leading-relaxed whitespace-pre-line">{description}</p>
        </section>
      )}

      {sections.length > 0 && (
        <Accordion type="multiple" defaultValue={sections.slice(0, 1).map((s) => s.key)} className="max-w-3xl rounded-xl border px-4">
          {sections.map((s) => (
            <AccordionItem key={s.key} value={s.key} className="last:border-b-0">
              <AccordionTrigger className="text-left text-base font-semibold">{s.title}</AccordionTrigger>
              <AccordionContent className="text-base leading-relaxed whitespace-pre-line text-muted-foreground">{s.value}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      <p className="flex max-w-3xl items-start gap-2 text-xs text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        Information is for reference only. Read the package leaflet and consult a doctor or pharmacist before use.
      </p>
    </div>
  );
}

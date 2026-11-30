import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, ShieldCheck, Truck } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/components/ProductCard";
import { supabase } from "@/lib/supabase";
import type { Category, Product } from "@/lib/types";
import { searchFilter } from "@/lib/catalog-utils";

const PAGE_SIZE = 1000;

export default function Home() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "";
  const q = params.get("q") || "";
  const [search, setSearch] = useState(q);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[] | null>(null);

  useEffect(() => {
    supabase.from("categories").select("id,name,slug").order("name").then(({ data }) => setCategories(data ?? []));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      const next = new URLSearchParams(params);
      if (search) next.set("q", search);
      else next.delete("q");
      if (next.toString() !== params.toString()) setParams(next, { replace: true });
    }, 300);
    return () => clearTimeout(t);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setProducts(null);
    const cat = categories.find((c) => c.slug === category);
    if (category && !cat && categories.length === 0) return;
    let cancelled = false;
    (async () => {
      // Load every matching product, page by page, so a server row cap never cuts the catalog short.
      const all: Product[] = [];
      for (;;) {
        let query = supabase
          .from("products")
          .select("*", { count: "exact" })
          .eq("is_active", true)
          .order("name")
          .order("id")
          .range(all.length, all.length + PAGE_SIZE - 1);
        if (cat) query = query.eq("category_id", cat.id);
        const filter = searchFilter(q);
        if (filter) query = query.or(filter);
        const { data, error, count } = await query;
        if (cancelled) return;
        if (error) {
          toast.error("Could not load products", { description: error.message });
          break;
        }
        const rows = (data as Product[]) ?? [];
        all.push(...rows);
        if (rows.length === 0 || all.length >= (count ?? 0)) break;
      }
      setProducts(all);
    })();
    return () => {
      cancelled = true;
    };
  }, [category, q, categories]);

  const pick = (slug: string) => {
    const next = new URLSearchParams(params);
    if (slug) next.set("category", slug);
    else next.delete("category");
    setParams(next);
  };

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-2xl p-8 text-primary-foreground sm:p-12" style={{ background: "var(--hero)" }}>
        <h1 className="max-w-xl text-3xl font-bold sm:text-4xl">Your health, delivered.</h1>
        <p className="mt-3 max-w-lg opacity-90">Medicines, vitamins and everyday care from a licensed pharmacy — ordered in minutes.</p>
        <div className="mt-6 flex flex-wrap gap-4 text-sm">
          <span className="flex items-center gap-2"><ShieldCheck className="size-4" aria-hidden /> Certified products</span>
          <span className="flex items-center gap-2"><Truck className="size-4" aria-hidden /> Fast delivery</span>
        </div>
      </section>

      <section className="space-y-4" aria-label="Filters">
        <div className="relative max-w-md">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input type="search" aria-label="Search products" placeholder="Search by name or active ingredient…" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Categories">
          <Button size="sm" variant={category === "" ? "default" : "outline"} aria-pressed={category === ""} onClick={() => pick("")}>All</Button>
          {categories.map((c) => (
            <Button key={c.id} size="sm" variant={category === c.slug ? "default" : "outline"} aria-pressed={category === c.slug} onClick={() => pick(c.slug)}>
              {c.name}
            </Button>
          ))}
        </div>
      </section>

      <section aria-label="Products" aria-busy={products === null}>
        {products === null ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-3 rounded-xl border p-3">
                <Skeleton className="aspect-square w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-6 w-1/3" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <p className="py-16 text-center text-muted-foreground">No products found.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        )}
      </section>
    </div>
  );
}

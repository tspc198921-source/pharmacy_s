import { useEffect, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { formatGEL } from "@/lib/cart-utils";
import { supabase } from "@/lib/supabase";
import type { Order } from "@/lib/types";
import { cn } from "@/lib/utils";

const statusVariant = { pending: "secondary", paid: "default", shipped: "default", cancelled: "destructive" } as const;

export default function Orders() {
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [params] = useSearchParams();
  const fresh = params.get("new");

  useEffect(() => {
    if (!user) return;
    supabase
      .from("orders")
      .select("id,status,total,created_at,order_items(id,quantity,unit_price,product_id,products(name,slug,image_url))")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) toast.error("Could not load orders", { description: error.message });
        setOrders((data as unknown as Order[]) ?? []);
      });
  }, [user]);

  if (!loading && !user) return <Navigate to="/login?next=/orders" replace />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My orders</h1>
      {orders === null ? (
        <div className="space-y-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}</div>
      ) : orders.length === 0 ? (
        <p className="text-muted-foreground">No orders yet. <Link to="/" className="text-primary underline">Start shopping</Link></p>
      ) : (
        orders.map((o) => (
          <article key={o.id} className={cn("rounded-xl border p-5", String(o.id) === fresh && "border-primary ring-2 ring-primary/30")}>
            <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-semibold">Order #{o.id}</h2>
                <p className="text-sm text-muted-foreground">{new Date(o.created_at).toLocaleString()}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={statusVariant[o.status]} className="capitalize">{o.status}</Badge>
                <span className="font-bold text-primary">{formatGEL(o.total)}</span>
              </div>
            </header>
            <ul className="divide-y text-sm">
              {o.order_items.map((it) => (
                <li key={it.id} className="flex justify-between gap-2 py-2">
                  <span className="min-w-0 truncate">
                    {it.products ? <Link to={`/product/${it.products.slug}`} className="hover:text-primary">{it.products.name}</Link> : `Product #${it.product_id}`} × {it.quantity}
                  </span>
                  <span className="shrink-0">{formatGEL(it.unit_price * it.quantity)}</span>
                </li>
              ))}
            </ul>
          </article>
        ))
      )}
    </div>
  );
}

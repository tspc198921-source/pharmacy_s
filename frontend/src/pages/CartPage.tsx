import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/ProductImage";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { formatGEL, toRpcItems } from "@/lib/cart-utils";
import { supabase } from "@/lib/supabase";

export default function CartPage() {
  const { items, total, setQty, clear } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function checkout() {
    if (!user) {
      toast.info("Please log in to check out");
      navigate("/login?next=/cart");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.rpc("place_order", { items: toRpcItems(items) });
    setBusy(false);
    if (error) {
      toast.error("Checkout failed", { description: error.message });
      return;
    }
    clear();
    toast.success(`Order #${data} placed!`);
    navigate(`/orders?new=${data}`);
  }

  if (items.length === 0)
    return (
      <div className="py-16 text-center">
        <h1 className="text-2xl font-semibold">Your cart is empty</h1>
        <Button asChild className="mt-4"><Link to="/">Browse products</Link></Button>
      </div>
    );

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <section>
        <h1 className="mb-4 text-2xl font-bold">Cart</h1>
        <ul className="divide-y rounded-xl border">
          {items.map((i) => (
            <li key={i.product_id} className="grid grid-cols-[64px_minmax(0,1fr)] gap-4 p-4 sm:grid-cols-[64px_minmax(0,1fr)_auto] sm:items-center">
              <ProductImage src={i.image_url} alt={i.name} className="size-16 rounded-md" />
              <div className="min-w-0">
                <Link to={`/product/${i.slug}`} className="block truncate font-medium hover:text-primary">{i.name}</Link>
                <p className="text-sm text-muted-foreground">{formatGEL(i.price)} each</p>
              </div>
              <div className="col-span-2 flex items-center justify-between gap-3 sm:col-span-1">
                <div className="flex items-center rounded-md border" role="group" aria-label={`Quantity of ${i.name}`}>
                  <Button variant="ghost" size="icon" aria-label="Decrease" onClick={() => setQty(i.product_id, i.quantity - 1)}><Minus className="size-4" /></Button>
                  <span className="w-8 text-center">{i.quantity}</span>
                  <Button variant="ghost" size="icon" aria-label="Increase" disabled={i.quantity >= i.stock} onClick={() => setQty(i.product_id, i.quantity + 1)}><Plus className="size-4" /></Button>
                </div>
                <span className="w-24 text-right font-semibold">{formatGEL(i.price * i.quantity)}</span>
                <Button variant="ghost" size="icon" aria-label={`Remove ${i.name}`} onClick={() => setQty(i.product_id, 0)}><Trash2 className="size-4" /></Button>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <aside className="h-fit space-y-4 rounded-xl border bg-secondary/50 p-6">
        <h2 className="text-lg font-semibold">Summary</h2>
        <div className="flex justify-between text-lg"><span>Total</span><span className="font-bold text-primary">{formatGEL(total)}</span></div>
        <Button className="w-full" size="lg" disabled={busy} onClick={checkout}>
          {busy ? "Placing order…" : user ? "Checkout" : "Log in to checkout"}
        </Button>
      </aside>
    </div>
  );
}

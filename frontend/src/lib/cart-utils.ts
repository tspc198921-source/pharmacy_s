export type CartItem = {
  product_id: number;
  slug: string;
  name: string;
  price: number;
  image_url: string | null;
  stock: number;
  quantity: number;
};

export function addItem(cart: CartItem[], item: CartItem): CartItem[] {
  const existing = cart.find((c) => c.product_id === item.product_id);
  if (!existing) return [...cart, { ...item, quantity: Math.min(item.quantity, item.stock) }];
  return cart.map((c) =>
    c.product_id === item.product_id
      ? { ...c, ...item, quantity: Math.min(c.quantity + item.quantity, item.stock) }
      : c,
  );
}

export function setQuantity(cart: CartItem[], productId: number, quantity: number): CartItem[] {
  if (quantity <= 0) return cart.filter((c) => c.product_id !== productId);
  return cart.map((c) =>
    c.product_id === productId ? { ...c, quantity: Math.min(quantity, c.stock) } : c,
  );
}

export function cartTotal(cart: CartItem[]): number {
  return Math.round(cart.reduce((s, c) => s + c.price * c.quantity, 0) * 100) / 100;
}

export function toRpcItems(cart: CartItem[]) {
  return cart.map((c) => ({ product_id: c.product_id, quantity: c.quantity }));
}

export const formatGEL = (n: number) =>
  new Intl.NumberFormat("ka-GE", { style: "currency", currency: "GEL" }).format(Number(n));

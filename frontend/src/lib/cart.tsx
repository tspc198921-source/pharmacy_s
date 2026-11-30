import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { addItem, cartTotal, setQuantity, type CartItem } from "./cart-utils";

const KEY = "pharmacy-cart";
type Ctx = {
  items: CartItem[];
  count: number;
  total: number;
  add: (i: CartItem) => void;
  setQty: (id: number, q: number) => void;
  clear: () => void;
};
const CartContext = createContext<Ctx | null>(null);

function load(): CartItem[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]") as CartItem[];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(load);
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(items)), [items]);
  return (
    <CartContext.Provider
      value={{
        items,
        count: items.reduce((s, i) => s + i.quantity, 0),
        total: cartTotal(items),
        add: (i) => setItems((c) => addItem(c, i)),
        setQty: (id, q) => setItems((c) => setQuantity(c, id, q)),
        clear: () => setItems([]),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}

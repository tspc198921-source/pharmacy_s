import { addItem, cartTotal, setQuantity, toRpcItems, type CartItem } from "@/lib/cart-utils";

const base: CartItem = { product_id: 1, slug: "a", name: "A", price: 2.5, image_url: null, stock: 5, quantity: 2 };

describe("cart", () => {
  it("merges quantities for the same product, capped at stock", () => {
    const c = addItem(addItem([], base), { ...base, quantity: 4 });
    expect(c).toHaveLength(1);
    expect(c[0]!.quantity).toBe(5);
  });
  it("removes an item when quantity reaches 0", () => {
    expect(setQuantity([base], 1, 0)).toEqual([]);
  });
  it("totals price × quantity", () => {
    expect(cartTotal([base, { ...base, product_id: 2, price: 10, quantity: 1 }])).toBe(15);
  });
  it("sends only product_id and quantity to place_order", () => {
    expect(toRpcItems([base])).toEqual([{ product_id: 1, quantity: 2 }]);
  });
});

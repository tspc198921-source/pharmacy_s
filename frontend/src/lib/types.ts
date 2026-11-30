export type Category = { id: number; name: string; slug: string };
export type Product = {
  id: number;
  category_id: number | null;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  stock: number;
  image_url: string | null;
  requires_prescription: boolean;
  is_active: boolean;
};
export type OrderStatus = "pending" | "paid" | "shipped" | "cancelled";
export type Order = {
  id: number | string;
  status: OrderStatus;
  total: number;
  created_at: string;
  order_items: {
    id: number | string;
    quantity: number;
    unit_price: number;
    product_id: number;
    products: { name: string; slug: string; image_url: string | null } | null;
  }[];
};

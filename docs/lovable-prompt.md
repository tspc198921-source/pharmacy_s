# Lovable prompt (paste into lovable.dev as one message)

Build a modern, clean online pharmacy shop with React + Vite + TypeScript + Tailwind + shadcn/ui.
Use `@supabase/supabase-js`. Do NOT connect Lovable Cloud or create a new Supabase project — read the
connection from env vars `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `src/lib/supabase.ts`.
The database already exists with this schema (do not create migrations):

- `profiles(id uuid, email, full_name, role 'customer'|'admin')` — created automatically on signup.
- `categories(id, name, slug)`
- `products(id, category_id, name, slug, description, price, stock, image_url, requires_prescription, is_active, created_at, updated_at)`
- `orders(id, user_id, status 'pending'|'paid'|'shipped'|'cancelled', total, created_at)`
- `order_items(id, order_id, product_id, quantity, unit_price)`
- RPC `place_order(items jsonb)` where items = `[{product_id, quantity}]`; returns the new order id.
  Always check out through this RPC (never insert into orders directly).
- Public storage bucket `product-images` (admins can upload).

Pages:
1. **Home / catalog** — hero, category filter, search, product grid (image, name, price,
   "Rx" badge when `requires_prescription`, out-of-stock state).
2. **Product page** — `/product/:slug` with description, price, stock, add-to-cart with quantity.
3. **Cart** — stored in localStorage; edit quantities, total, "Checkout" calls `place_order`
   (requires login; show errors such as insufficient stock).
4. **Auth** — Register (email, password, full name stored in user metadata `full_name`), Login, Logout,
   using Supabase Auth. Show the user menu in the header.
5. **My orders** — list of the user's orders with items.
6. **Admin panel** `/admin` — only visible/accessible when `profiles.role = 'admin'`:
   - Products table with create / edit / delete, toggle active, edit description, price, stock, category.
   - Image upload to bucket `product-images` (path `products/<uuid>.<ext>`), save the public URL into `image_url`,
     with preview and replace.
   - Categories CRUD.
   - Orders list with status change.

Design: green/white pharmacy look, responsive, accessible, loading skeletons, toast notifications.
Keep the build output in `dist` (`npm run build`) and include an ESLint config.

# GreenLeaf Pharmacy

Build a modern, clean online pharmacy shop as a PURE CLIENT-SIDE SPA: React + Vite + TypeScript + Tailwind + shadcn/ui + react-router. No SSR, no server functions, no Lovable Cloud backend — it must build with `npm run build` into static files in `dist/` that are served by nginx.

Use `@supabase/supabase-js`. Do NOT enable Lovable Cloud and do NOT create a Supabase project or migrations. Create the client in `src/lib/supabase.ts` from env vars `import.meta.env.VITE_SUPABASE_URL` and `import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY` (self-hosted Supabase, already running). The database already exists with this schema:

- `profiles(id uuid, email, full_name, role 'customer'|'admin')` — created automatically on signup.
- `categories(id bigint, name, slug)`
- `products(id bigint, category_id, name, slug, description, price numeric, stock int, image_url, requires_prescription bool, is_active bool, created_at, updated_at)` — anonymous users can read active products.
- `orders(id, user_id, status 'pending'|'paid'|'shipped'|'cancelled', total, created_at)` — users read their own.
- `order_items(id, order_id, product_id, quantity, unit_price)`
- RPC `place_order(items jsonb)` where items = `[{product_id, quantity}]`; returns the new order id. Always check out through `supabase.rpc('place_order', { items })` (never insert into orders directly).

Pages:
1. Home / catalog — hero, category filter, search, product grid (image, name, price in GEL, "Rx" badge when requires_prescription, out-of-stock state).
2. Product page `/product/:slug` — description, price, stock, add-to-cart with quantity.
3. Cart — stored in localStorage; edit quantities, total, "Checkout" calls place_order (requires login; show errors such as insufficient stock), then clears the cart and shows the order.
4. Auth — Register (email, password, full name stored in user metadata `full_name`), Login, Logout with Supabase Auth email/password. User menu in the header.
5. My orders `/orders` — the user's orders with their items and product names.

Do NOT build any admin pages — admin is a separate app. Product images are public URLs in `image_url`; show a placeholder when empty.

Design: green/white pharmacy look, responsive, accessible, loading skeletons, toast notifications. Include an ESLint config. Add a `.env.example` with the two VITE_ variables.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/fdd00a96-18a2-4bec-8523-609f8e4b512a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

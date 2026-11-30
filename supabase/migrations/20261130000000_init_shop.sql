-- Pharmacy online shop: core schema, auth profiles, RLS, storage

-- ---------- Profiles (1:1 with auth.users) ----------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  full_name   text,
  role        text not null default 'customer' check (role in ('customer', 'admin')),
  created_at  timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Catalog ----------
create table public.categories (
  id          bigint generated always as identity primary key,
  name        text not null unique,
  slug        text not null unique,
  created_at  timestamptz not null default now()
);

create table public.products (
  id            bigint generated always as identity primary key,
  category_id   bigint references public.categories(id) on delete set null,
  name          text not null,
  slug          text not null unique,
  description   text,
  price         numeric(10,2) not null check (price >= 0),
  stock         integer not null default 0 check (stock >= 0),
  image_url     text,
  requires_prescription boolean not null default false,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index products_category_idx on public.products(category_id);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- ---------- Orders ----------
create table public.orders (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  status      text not null default 'pending'
              check (status in ('pending', 'paid', 'shipped', 'cancelled')),
  total       numeric(10,2) not null default 0,
  created_at  timestamptz not null default now()
);

create table public.order_items (
  id          bigint generated always as identity primary key,
  order_id    bigint not null references public.orders(id) on delete cascade,
  product_id  bigint not null references public.products(id),
  quantity    integer not null check (quantity > 0),
  unit_price  numeric(10,2) not null
);

-- ---------- Row Level Security ----------
alter table public.profiles    enable row level security;
alter table public.categories  enable row level security;
alter table public.products    enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

-- profiles: users see/edit their own; admins see all. Role changes are admin-only.
create policy "own profile read"   on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "own profile update" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid());

-- Only admins (or the service role / SQL console, where auth.uid() is null) may change roles.
create or replace function public.guard_role_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'only admins can change roles';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_role before update on public.profiles
  for each row execute function public.guard_role_change();
create policy "admin profile all"  on public.profiles for all using (public.is_admin()) with check (public.is_admin());

-- catalog: public read, admin write
create policy "categories read"  on public.categories for select using (true);
create policy "categories admin" on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy "products read"    on public.products for select using (is_active or public.is_admin());
create policy "products admin"   on public.products for all using (public.is_admin()) with check (public.is_admin());

-- orders: owner or admin
create policy "orders read"   on public.orders for select using (user_id = auth.uid() or public.is_admin());
create policy "orders admin"  on public.orders for update using (public.is_admin()) with check (public.is_admin());
create policy "items read"    on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));

-- Checkout goes through this function so prices/stock are taken from the DB, not the client.
create or replace function public.place_order(items jsonb)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id bigint;
  v_item     jsonb;
  v_product  public.products%rowtype;
  v_qty      integer;
  v_total    numeric(10,2) := 0;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if jsonb_array_length(items) = 0 then
    raise exception 'cart is empty';
  end if;

  insert into public.orders (user_id) values (auth.uid()) returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(items) loop
    v_qty := (v_item ->> 'quantity')::integer;
    select * into v_product from public.products
      where id = (v_item ->> 'product_id')::bigint and is_active
      for update;
    if not found then
      raise exception 'product % not available', v_item ->> 'product_id';
    end if;
    if v_qty is null or v_qty <= 0 or v_product.stock < v_qty then
      raise exception 'insufficient stock for %', v_product.name;
    end if;

    update public.products set stock = stock - v_qty where id = v_product.id;
    insert into public.order_items (order_id, product_id, quantity, unit_price)
      values (v_order_id, v_product.id, v_qty, v_product.price);
    v_total := v_total + v_qty * v_product.price;
  end loop;

  update public.orders set total = v_total where id = v_order_id;
  return v_order_id;
end;
$$;

grant execute on function public.place_order(jsonb) to authenticated;

-- ---------- Storage: product images ----------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "product images public read" on storage.objects for select
  using (bucket_id = 'product-images');
create policy "product images admin insert" on storage.objects for insert
  with check (bucket_id = 'product-images' and public.is_admin());
create policy "product images admin update" on storage.objects for update
  using (bucket_id = 'product-images' and public.is_admin());
create policy "product images admin delete" on storage.objects for delete
  using (bucket_id = 'product-images' and public.is_admin());

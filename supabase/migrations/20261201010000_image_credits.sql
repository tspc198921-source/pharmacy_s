-- Attribution for product photos (Wikimedia Commons licences require crediting the author).
alter table public.products
  add column if not exists image_credit text,   -- e.g. "Photo: Jane Doe, CC BY-SA 4.0, via Wikimedia Commons"
  add column if not exists image_source text;   -- link to the file page on Wikimedia Commons

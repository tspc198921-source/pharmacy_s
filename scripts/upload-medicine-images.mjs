// Uploads supabase/seed-images/* to the Supabase storage bucket "product-images" and links them to
// products (image_url, image_credit, image_source). Idempotent: re-uploads with upsert and only
// touches products that have a photo in seed-images/credits.json.
//
// Env:
//   SUPABASE_API_URL      URL the script talks to (in cluster: http://supabase-supabase-kong.supabase.svc.cluster.local:8000)
//   SUPABASE_PUBLIC_URL   URL browsers use for images (http://supabase.local)
//   SUPABASE_SERVICE_KEY  service_role key (bypasses RLS; never ship to a browser)
import { readFileSync } from 'node:fs';

const api = process.env.SUPABASE_API_URL ?? 'http://supabase.local';
const pub = process.env.SUPABASE_PUBLIC_URL ?? 'http://supabase.local';
const key = process.env.SUPABASE_SERVICE_KEY;
if (!key) throw new Error('SUPABASE_SERVICE_KEY is not set');

const dir = new URL('../supabase/seed-images/', import.meta.url);
const credits = JSON.parse(readFileSync(new URL('credits.json', dir), 'utf8'));
const auth = { apikey: key, Authorization: `Bearer ${key}` };

let ok = 0;
for (const [slug, c] of Object.entries(credits)) {
  const path = `medicines/${c.file}`;
  const type = c.file.endsWith('.png') ? 'image/png' : c.file.endsWith('.webp') ? 'image/webp' : 'image/jpeg';
  const up = await fetch(`${api}/storage/v1/object/product-images/${path}`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': type, 'x-upsert': 'true', 'Cache-Control': 'max-age=86400' },
    body: readFileSync(new URL(c.file, dir)),
  });
  if (!up.ok) throw new Error(`upload ${slug}: ${up.status} ${await up.text()}`);

  const author = c.author.replace(/\s*\((talk|contribs)\)/gi, '').trim() || 'Unknown';
  const license = /^(BY|CC0|PDM)/i.test(c.license) ? `CC ${c.license}` : c.license;   // Openverse omits "CC"
  const credit = c.creditText ?? `Photo: ${author}, ${license}, via ${c.via ?? 'Wikimedia Commons'}`;
  const patch = await fetch(`${api}/rest/v1/products?slug=eq.${encodeURIComponent(slug)}`, {
    method: 'PATCH',
    headers: { ...auth, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({
      image_url: `${pub}/storage/v1/object/public/product-images/${path}`,
      image_credit: credit.slice(0, 300),
      image_source: c.source,
    }),
  });
  if (!patch.ok) throw new Error(`update ${slug}: ${patch.status} ${await patch.text()}`);
  ok++;
}
console.log(`Uploaded and linked ${ok} medicine photos.`);

// Web image search (Bing) for medicines that still have no photo.
// NOTE: images found this way are usually copyrighted (pharmacies/manufacturers). They are used
// here for a LOCAL demo shop only and are marked with license "unknown - local demo only".
// Replace them before publishing the shop.
// Downloads the top 3 results per medicine to supabase/seed-images/web-candidates/<slug>-<n>.<ext>
// for manual review. Usage: node scripts/fetch-images-web.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const seed = new URL('supabase/seed-images/', root);
const outDir = new URL('web-candidates/', seed);
mkdirSync(outDir, { recursive: true });
const have = JSON.parse(readFileSync(new URL('credits.json', seed), 'utf8'));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const sql = readFileSync(new URL('supabase/migrations/20261201000000_medicine_catalog.sql', root), 'utf8');
const meds = [...sql.matchAll(/^\('[a-z-]+','([^']+)','([a-z0-9-]+)'/gm)]
  .map(([, name, slug]) => ({ name, slug }))
  .filter((m) => !have[m.slug]);

const index = {};
for (const m of meds) {
  const q = `${m.name} package`;
  const r = await fetch(`https://www.bing.com/images/search?q=${encodeURIComponent(q)}&form=HDRSC2&first=1`, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
  });
  const html = await r.text();
  const urls = [...html.matchAll(/murl&quot;:&quot;(.*?)&quot;/g)].map((x) => x[1].replace(/\\\//g, '/'));
  index[m.slug] = [];
  let n = 0;
  for (const url of urls) {
    if (n >= 3) break;
    try {
      const img = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(10000) });
      const type = img.headers.get('content-type') ?? '';
      if (!img.ok || !/^image\/(jpeg|png|webp)/.test(type)) continue;
      const buf = Buffer.from(await img.arrayBuffer());
      if (buf.length < 8000) continue;                                  // skip tiny thumbnails/icons
      n++;
      const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg';
      const file = `${m.slug}-${n}.${ext}`;
      writeFileSync(new URL(file, outDir), buf);
      index[m.slug].push({ file, source: url, domain: new URL(url).hostname.replace(/^www\./, '') });
    } catch { /* unreachable host, skip */ }
  }
  console.log(`${n ? 'OK  ' : 'MISS'}  ${m.slug} (${n})`);
  writeFileSync(new URL('index.json', outDir), JSON.stringify(index, null, 2));
  await sleep(1500);
}
console.log(`\nmedicines searched: ${meds.length}`);

// Second-chance photo search for medicines that still have no photo, from other legal sources:
//   1. Openverse (api.openverse.org) - openly licensed images (Flickr, museums, ...), commercial use allowed
//   2. DailyMed (U.S. National Library of Medicine) - official package label images
// Candidates go to supabase/seed-images/candidates/<slug>.<ext> + candidates/credits.json for MANUAL REVIEW.
// Approved ones are then moved into supabase/seed-images/ and added to its credits.json.
// Usage: node scripts/fetch-images-alt.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const seed = new URL('supabase/seed-images/', root);
const outDir = new URL('candidates/', seed);
mkdirSync(outDir, { recursive: true });
const have = JSON.parse(readFileSync(new URL('credits.json', seed), 'utf8'));
const candFile = new URL('credits.json', outDir);
const cands = existsSync(candFile) ? JSON.parse(readFileSync(candFile, 'utf8')) : {};
const UA = 'pharmacy-demo-image-fetcher/1.0 (educational project)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const sql = readFileSync(new URL('supabase/migrations/20261201000000_medicine_catalog.sql', root), 'utf8');
const meds = [...sql.matchAll(/^\('[a-z-]+','([^']+)','([a-z0-9-]+)','([^']+)','[^']*','([^']+)'/gm)]
  .map(([, name, slug, ingredient, form]) => ({ name, slug, ingredient, form }))
  .filter((m) => !have[m.slug] && !cands[m.slug]);

async function getJson(url) {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
    if (r.status === 429 || r.status >= 500) { await sleep(8000 * (i + 1)); continue; }
    if (!r.ok) return null;
    return r.json();
  }
  return null;
}

async function download(url) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    const type = r.headers.get('content-type') ?? '';
    if (r.ok && /^image\/(jpeg|png)/.test(type)) return { buf: Buffer.from(await r.arrayBuffer()), ext: type.includes('png') ? 'png' : 'jpg' };
    if (r.status === 429 || r.status >= 500) { await sleep(5000 * (i + 1)); continue; }
    return null;
  }
  return null;
}

const BAD = /(structure|molecule|formula|diagram|chart|logo|map|protest|poster|cartoon|drawing|illustration)/i;

async function openverse(m) {
  const base = m.ingredient.split(/[ ,(/+]/)[0].toLowerCase();
  const formWord = /cream|gel/i.test(m.form) ? 'cream' : /spray/i.test(m.form) ? 'spray' : /drops/i.test(m.form) ? 'eye drops'
    : /syrup|solution|suspension/i.test(m.form) ? 'bottle' : /inhal/i.test(m.form) ? 'inhaler' : 'tablets';
  for (const q of [`${base} ${formWord}`, base]) {
    const u = new URL('https://api.openverse.org/v1/images/');
    u.searchParams.set('q', q);
    u.searchParams.set('license_type', 'commercial');
    u.searchParams.set('page_size', '20');
    const j = await getJson(u);
    await sleep(4000);                                   // anonymous Openverse limit
    for (const r of j?.results ?? []) {
      const text = `${r.title ?? ''} ${(r.tags ?? []).map((t) => t.name).join(' ')}`.toLowerCase();
      if (!text.includes(base) || BAD.test(text) || (r.width && r.width < 300)) continue;
      const img = await download(r.url);
      if (!img) continue;
      return { ...img, title: r.title, author: r.creator || 'Unknown',
        license: `${(r.license ?? '').toUpperCase()} ${r.license_version ?? ''}`.trim(), source: r.foreign_landing_url,
        via: `Openverse/${r.source}` };
    }
  }
  return null;
}

async function dailymed(m) {
  const base = m.ingredient.split(/[ ,(/+]/)[0].toLowerCase();
  const list = await getJson(`https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json?drug_name=${encodeURIComponent(base)}&pagesize=5`);
  for (const spl of list?.data ?? []) {
    const media = await getJson(`https://dailymed.nlm.nih.gov/dailymed/services/v2/spls/${spl.setid}/media.json`);
    const imgs = (media?.data?.media ?? []).filter((x) => /image\/jpe?g/.test(x.mime_type));
    // Package / carton / label images are usually the last ones in an SPL.
    const pick = imgs.findLast((x) => /carton|label|package|pdp|principal/i.test(x.name)) ?? imgs.at(-1);
    if (!pick) continue;
    const img = await download(pick.url);
    if (!img) continue;
    return { ...img, title: spl.title, author: 'U.S. National Library of Medicine (DailyMed)',
      license: 'DailyMed package label', source: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${spl.setid}`,
      via: 'DailyMed' };
  }
  return null;
}

let found = 0;
for (const m of meds) {
  const hit = (await openverse(m)) ?? (await dailymed(m));
  if (!hit) { console.log(`MISS  ${m.slug}`); continue; }
  const file = `${m.slug}.${hit.ext}`;
  writeFileSync(new URL(file, outDir), hit.buf);
  cands[m.slug] = { file, title: hit.title, author: hit.author, license: hit.license, source: hit.source, via: hit.via };
  writeFileSync(candFile, JSON.stringify(cands, null, 2));
  found++;
  console.log(`OK    ${m.slug.padEnd(26)} [${hit.via}] ${hit.title}`);
}
console.log(`\ncandidates found: ${found} of ${meds.length}`);

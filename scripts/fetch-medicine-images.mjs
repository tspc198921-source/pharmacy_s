// Finds a freely licensed real photo for every medicine on Wikimedia Commons.
// Writes images to supabase/seed-images/<slug>.jpg and credits to supabase/seed-images/credits.json.
// Usage: node scripts/fetch-medicine-images.mjs [--only slug1,slug2] [--query slug="custom search"]
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const outDir = new URL('supabase/seed-images/', root);
mkdirSync(outDir, { recursive: true });
const creditsFile = new URL('credits.json', outDir);
const credits = existsSync(creditsFile) ? JSON.parse(readFileSync(creditsFile, 'utf8')) : {};

const UA = 'pharmacy-demo-image-fetcher/1.0 (educational project)';
const API = 'https://commons.wikimedia.org/w/api.php';

// Medicine list straight from the migration (slug + active ingredient + dosage form).
const sql = readFileSync(new URL('supabase/migrations/20261201000000_medicine_catalog.sql', root), 'utf8');
const meds = [...sql.matchAll(/^\('[a-z-]+','([^']+)','([a-z0-9-]+)','([^']+)','[^']*','([^']+)'/gm)]
  .map(([, name, slug, ingredient, form]) => ({ name, slug, ingredient, form }));

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const custom = Object.fromEntries(args.filter((a) => a.startsWith('--query=')).map((a) => {
  const [slug, q] = a.slice(8).split('=');
  return [slug, q];
}));

const BAD = /(structure|skeletal|molecule|ball[- ]and|3d|space[- ]?fill|formula|chemical|synthesis|reaction|chart|graph|diagram|map|logo|mechanism|crystal|\.svg|spectrum|plot|protein|receptor|enzyme|cell|xray|x-ray|patent|ad\b|advert|poster)/i;
const GOOD = /(tablet|pill|capsule|pack|box|blister|bottle|cream|tube|gel|inhaler|spray|syrup|drops|sachet|lozenge|medicine|medication|drug|vial|ampoule|carton|strip)/i;

const strip = (h = '') => h.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

// Well-known brand names: many Commons photos of packs are titled by brand.
const BRANDS = {
  paracetamol: ['panadol', 'tylenol', 'acetaminophen'], ibuprofen: ['nurofen', 'advil'], acetylsalicylic: ['aspirin'],
  naproxen: ['aleve'], diclofenac: ['voltaren'], metamizole: ['analgin', 'novalgin', 'dipyrone'], ketorolac: ['toradol'],
  ascorbic: ['vitamin c'], cholecalciferol: ['vitamin d'], cyanocobalamin: ['vitamin b12'], ferrous: ['iron supplement'],
  calcium: ['calcium tablets'], fish: ['omega-3', 'fish oil'], acetylcysteine: ['fluimucil', 'acc'], xylometazoline: ['otrivin'],
  oxymetazoline: ['nasivin', 'afrin'], dextromethorphan: ['robitussin'], guaifenesin: ['mucinex'], amoxicillin: ['augmentin', 'amoxil'],
  azithromycin: ['zithromax', 'sumamed'], clarithromycin: ['klacid', 'biaxin'], ciprofloxacin: ['cipro'], levofloxacin: ['levaquin', 'tavanic'],
  doxycycline: ['vibramycin'], cefuroxime: ['zinnat'], cefalexin: ['keflex', 'cephalexin'], metronidazole: ['flagyl'],
  amlodipine: ['norvasc'], lisinopril: ['zestril'], enalapril: ['vasotec', 'renitec'], losartan: ['cozaar'], valsartan: ['diovan'],
  bisoprolol: ['concor'], metoprolol: ['betaloc', 'lopressor', 'toprol'], atorvastatin: ['lipitor'], rosuvastatin: ['crestor'],
  clopidogrel: ['plavix'], furosemide: ['lasix'], omeprazole: ['losec', 'prilosec'], pantoprazole: ['nolpaza', 'protonix', 'controloc'],
  famotidine: ['pepcid'], aluminium: ['maalox', 'almagel', 'antacid'], loperamide: ['imodium'], glucose: ['oral rehydration', 'ors'],
  simeticone: ['espumisan', 'simethicone'], drotaverine: ['no-spa', 'nospa'], lactulose: ['duphalac'], diosmectite: ['smecta'],
  cetirizine: ['zyrtec'], loratadine: ['claritin'], desloratadine: ['aerius', 'clarinex'], fexofenadine: ['allegra', 'telfast'],
  levocetirizine: ['xyzal'], mometasone: ['nasonex'], metformin: ['glucophage'], gliclazide: ['diamicron'], glimepiride: ['amaryl'],
  sitagliptin: ['januvia'], empagliflozin: ['jardiance'], salbutamol: ['ventolin', 'albuterol'], budesonide: ['symbicort'],
  montelukast: ['singulair'], beclometasone: ['qvar', 'clenil', 'beclomethasone'], hydrocortisone: ['hydrocortisone cream'],
  clotrimazole: ['canesten'], terbinafine: ['lamisil'], aciclovir: ['zovirax', 'acyclovir'], dexpanthenol: ['bepanthen'],
  sertraline: ['zoloft'], escitalopram: ['cipralex', 'lexapro'], gabapentin: ['neurontin'], sumatriptan: ['imitrex', 'imigran'],
  melatonin: ['melatonin'], betahistine: ['betaserc'], oseltamivir: ['tamiflu'], valaciclovir: ['valtrex', 'valacyclovir'],
  fluconazole: ['diflucan'], hypromellose: ['artificial tears', 'eye drops'], tobramycin: ['tobrex'], ketotifen: ['zaditor', 'zaditen'],
  tamsulosin: ['flomax', 'omnic'], sildenafil: ['viagra'], nitrofurantoin: ['macrobid', 'macrodantin'],
  levothyroxine: ['synthroid', 'euthyrox', 'l-thyroxine'], prednisolone: ['prednisone', 'prednisolone'],
};

async function search(query) {
  const u = new URL(API);
  Object.entries({
    action: 'query', format: 'json', generator: 'search', gsrnamespace: '6', gsrlimit: '30',
    gsrsearch: query, prop: 'imageinfo', iiprop: 'url|mime|size|extmetadata', iiurlwidth: '800',
  }).forEach(([k, v]) => u.searchParams.set(k, v));
  for (let attempt = 0; attempt < 6; attempt++) {
    const r = await fetch(u, { headers: { 'User-Agent': UA } });
    if (r.status === 429 || r.status >= 500) {                     // rate limited: back off and retry
      await new Promise((res) => setTimeout(res, 5000 * (attempt + 1)));
      continue;
    }
    if (!r.ok) throw new Error(`Commons ${r.status}`);
    const j = await r.json();
    return Object.values(j.query?.pages ?? {});
  }
  throw new Error('Commons still rate-limiting after retries');
}

function score(page, words) {
  const t = page.title.toLowerCase();
  const ii = page.imageinfo?.[0];
  if (!ii || !/image\/(jpeg|png)/.test(ii.mime) || BAD.test(t) || ii.width < 300) return -1;
  const cats = (ii.extmetadata?.Categories?.value ?? '').toLowerCase();
  let s = 0;
  // The medicine itself must be named in the file title or its Commons categories.
  if (words.some((w) => t.includes(w))) s += 6;
  else if (words.some((w) => cats.includes(w))) s += 5;
  else return -1;
  if (GOOD.test(t) || GOOD.test(cats)) s += 4;
  if (ii.mime === 'image/jpeg') s += 1;          // photos are usually JPEG
  const lic = ii.extmetadata?.LicenseShortName?.value ?? '';
  if (!/(cc|public domain|pd)/i.test(lic)) return -1;   // only free licences
  return s;
}

const results = { found: [], missing: [] };
for (const m of meds) {
  if (only && !only.includes(m.slug)) continue;
  const base = m.ingredient.split(/[ ,(/+]/)[0].toLowerCase();       // e.g. "atorvastatin"
  const brands = BRANDS[base] ?? [];
  const words = [...new Set([base, m.slug.split('-')[0], ...brands])].filter((w) => w.length > 2);
  const queries = custom[m.slug] ? [custom[m.slug]]
    : [`${base} tablets OR pills OR capsules OR package OR box`, ...brands.slice(0, 2), base];
  let best = null;
  for (const q of queries) {
    const pages = await search(q);
    for (const p of pages) {
      const sc = score(p, words);
      if (sc >= 5 && (!best || sc > best.sc)) best = { ...p, sc };
    }
    if (best) break;
  }
  if (!best) { results.missing.push(m.slug); console.log(`MISS  ${m.slug}`); continue; }
  const ii = best.imageinfo[0];
  let img;
  for (let attempt = 0; attempt < 6; attempt++) {
    img = await fetch(ii.thumburl ?? ii.url, { headers: { 'User-Agent': UA } });
    if (img.ok && (img.headers.get('content-type') ?? '').startsWith('image/')) break;
    await new Promise((res) => setTimeout(res, 5000 * (attempt + 1)));   // rate limited / error page
  }
  if (!img.ok || !(img.headers.get('content-type') ?? '').startsWith('image/')) {
    results.missing.push(m.slug); console.log(`FAIL  ${m.slug} (download)`); continue;
  }
  const buf = Buffer.from(await img.arrayBuffer());
  const ext = ii.mime === 'image/png' ? 'png' : 'jpg';
  writeFileSync(new URL(`${m.slug}.${ext}`, outDir), buf);
  const md = ii.extmetadata ?? {};
  credits[m.slug] = {
    file: `${m.slug}.${ext}`,
    title: best.title.replace(/^File:/, ''),
    author: strip(md.Artist?.value) || 'Unknown',
    license: md.LicenseShortName?.value ?? '',
    source: ii.descriptionurl,
  };
  results.found.push(m.slug);
  console.log(`OK    ${m.slug.padEnd(28)} ${best.title}`);
  await new Promise((r) => setTimeout(r, 1500));  // be polite to the API
}
writeFileSync(creditsFile, JSON.stringify(credits, null, 2));
console.log(`\nfound ${results.found.length}, missing ${results.missing.length}: ${results.missing.join(', ')}`);

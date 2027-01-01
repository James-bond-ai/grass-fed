import fs from 'node:fs';
import { readShop } from './shop-feeds.mjs';
const farms = fs.readdirSync('data/farms').filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(`data/farms/${f}`))).filter((f) => f.listing_status === 'published');
const out = {};
let next = 0;
await Promise.all(Array.from({ length: 24 }, async () => {
  while (next < farms.length) { const f = farms[next++]; try { out[f.slug] = await readShop(f); } catch (e) { out[f.slug] = { system: null, why: e.message }; } }
}));
fs.mkdirSync('shops', { recursive: true });
fs.writeFileSync('shops/shops.json', JSON.stringify(out));
const c = {}; for (const r of Object.values(out)) { const k = r.system ?? `none: ${r.why}`; c[k] = (c[k] ?? 0) + 1; }
console.log(Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => `${v} ${k}`).join('\n'));
const RE = /ground beef|hamburger|ribeye|rib eye|strip steak|sirloin steak|chuck roast|half|quarter|1\/2|1\/4|whole (beef|cow|chicken)|dozen|eggs?\b|ground (pork|lamb)|pork chop|bacon|milk|butter|lamb chop|chicken breast/i;
console.log('ITEMS');
for (const [slug, r] of Object.entries(out)) for (const i of r.items ?? []) if (RE.test(i.title)) console.log(['@', slug, i.title.slice(0, 80), i.option.slice(0, 40), i.price, i.price_high ?? '', i.available ? 'y' : 'n', i.grams ?? '', i.text.slice(0, 160)].join('|'));

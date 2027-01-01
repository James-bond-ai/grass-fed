import fs from 'node:fs';
import { readShop } from './shop-feeds.mjs';
import { farmPrices, PRODUCTS } from './classify.mjs';
import { loadPublishedFarms } from '../../src/data/farms.mjs';
const farms = loadPublishedFarms();
const out = {};
let next = 0;
await Promise.all(Array.from({ length: 24 }, async () => {
  while (next < farms.length) { const f = farms[next++]; try { out[f.slug] = await readShop(f); } catch (e) { out[f.slug] = { system: null, why: e.message }; } }
}));
const c = {}; for (const r of Object.values(out)) { const k = r.system ?? `none: ${r.why}`; c[k] = (c[k] ?? 0) + 1; }
console.log(Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${v} ${k}`).join('\n'));
const obs = {};
for (const f of farms) { const r = out[f.slug]; if (!r.items) continue; const p = farmPrices(f, r.items); for (const o of p._outside ?? []) console.log('OUT|', f.slug, o); delete p._outside; for (const [k, v] of Object.entries(p)) (obs[k] ??= []).push({ slug: f.slug, ...v }); }
const q = (a, p) => { const i = (a.length - 1) * p; return a[Math.floor(i)] + (a[Math.ceil(i)] - a[Math.floor(i)]) * (i % 1); };
for (const k of Object.keys(PRODUCTS)) { const a = (obs[k] ?? []).sort((x, y) => x.price - y.price); const p = a.map((x) => x.price); if (!p.length) { console.log(`SUM|${k}|0`); continue; } console.log(`SUM|${k}|${p.length} farms|${a.filter((x) => x.in_stock).length} in stock|mean ${(p.reduce((s, x) => s + x, 0) / p.length).toFixed(2)}|median ${q(p, .5).toFixed(2)}|mid ${q(p, .25).toFixed(2)} to ${q(p, .75).toFixed(2)}|${p[0]} to ${p.at(-1)}`); for (const x of a) console.log(`OBS|${k}|${x.slug}|${x.price}|${x.items}|${x.in_stock ? 'y' : 'n'}|${x.example.title.slice(0, 70)}|${x.example.option.slice(0, 40)}|${x.example.price}`); }
const SH = /\b(half|quarter|whole|1\/2|1\/4|side)\b.*\b(beef|cow|steer|calf|side|share)\b|\b(beef|cow|steer) shares?\b|side of beef/i;
for (const f of farms) for (const i of out[f.slug].items ?? []) if (['grass-finished', 'grass-fed', 'both'].includes(f.feeding_claim?.category) && SH.test(i.title) && !/brisket|roast|tenderloin|chicken|pork|lamb|hog|rib|sirloin|strip|bone/i.test(i.title)) console.log(['SHR', f.slug, f.state ?? f.address?.state, f.feeding_claim.category, i.title.slice(0, 90), i.option.slice(0, 60), i.price, i.price_high ?? '', i.available ? 'y' : 'n', i.url, i.text.slice(0, 700)].join('|'));
for (const f of farms) for (const i of out[f.slug].items ?? []) if (/\bmilk\b|\bbutter\b/i.test(i.title) && !/soap|lotion|body|balm|goat|sheep|cheese|shea/i.test(i.title)) console.log(['DRY', f.slug, i.title.slice(0, 80), i.option.slice(0, 40), i.price, i.available ? 'y' : 'n'].join('|'));

// Reads this month's prices from farms' own online shops and writes
// data/prices/YYYY-MM.json. Also checks each hand-read price in
// data/prices/posted.json: still on the page means it counts for this month;
// gone means the Verifier agent needs to read that page again ("reread").
// Runs on GitHub (.github/workflows/prices.yml). --dry prints without writing.
// --keep reads nothing: it saves a copy of the hand-read prices each month counts,
// so editing posted.json later can't change a month already shown in the chart.
import fs from 'node:fs';
import path from 'node:path';
import { client, readShop, plain } from './shop-feeds.mjs';
import { farmPrices } from './classify.mjs';
import { loadPublishedFarms } from '../../src/data/farms.mjs';
import { PRICES_DIR, loadPrices, observations, average, ALL_PRODUCTS, keyOf, handPrices } from '../../src/data/prices.mjs';

const DRY = process.argv.includes('--dry');
const WORKERS = 24;

// Is a price such as "3099", "$12" or "12.50" in this text?
export function hasPrice(text, find, { bare = false } = {}) {
  const n = String(find).replace(/[$,]/g, '').replace(/\.00$/, '').replace('.', '\\.');
  return new RegExp(`${bare ? '(?<![\\d.])' : '\\$ ?'}${n}(?:${n.includes('\\.') ? '' : '\\.00'})?(?!\\d|\\.\\d)`).test(String(text).replace(/(\d),(?=\d{3})/g, '$1'));
}
const samePage = (a, b) => { try { const [x, y] = [new URL(a), new URL(b)]; return x.pathname.replace(/\/$/, '') === y.pathname.replace(/\/$/, ''); } catch { return false; } };
export function postedInShop(entry, items) {
  const here = items.filter((i) => samePage(i.url, entry.url));
  return here.length ? here.some((i) => entry.find.some((f) => i.price === Number(String(f).replace(/[$,]/g, '')) || hasPrice(`${i.title} ${i.option} ${i.text}`, f))) : null;
}
export function postedOnPage(entry, source) {
  const html = source.replace(/&quot;/g, '"').replace(/&#0?36;/g, '$'); // some shops keep their data in attributes
  const text = plain(html);
  return entry.find.some((f) => hasPrice(text, f) || hasPrice(html, f) || new RegExp(`"(?:price|amount|unit_price)\\w*"\\s*:\\s*"?${String(f).replace(/[$,]/g, '').replace('.', '\\.')}(?:\\.0+)?"?[,}]`).test(html));
}

// A second run in the same month adds to the first: a shop that didn't answer
// this time keeps the prices already read that month.
export function mergeMonth(old, now) {
  if (!old) return now;
  const confirmed = [...new Set([...old.confirmed, ...now.confirmed])].sort();
  return { ...now, ...(old.hand && { hand: old.hand }), read_from: old.read_from, shops: { ...old.shops, ...now.shops }, confirmed, reread: now.reread.filter((k) => !confirmed.includes(k)) };
}

// Copies the hand-read prices that count into each month's own file.
export function keepMonths(months, posted, slugs) {
  for (const m of months) m.hand = handPrices(m, posted).filter((h) => slugs.has(h.slug) || m.hand?.some((x) => keyOf(x) === keyOf(h)));
  return months;
}
const save = (m) => fs.writeFileSync(path.join(PRICES_DIR, `${m.month}.json`), `${JSON.stringify(m, null, 1)}\n`);

async function main() {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
  let month = { month: today.slice(0, 7), read_from: today, read_to: today, shops: {}, confirmed: [], reread: [] };
  const farms = loadPublishedFarms();
  const { months, posted } = loadPrices();
  const slugs = new Set(farms.map((f) => f.slug));
  if (!DRY) keepMonths(months, posted, slugs).forEach(save);
  if (process.argv.includes('--keep')) { console.log(`Saved the hand-read prices counted in ${months.map((m) => m.month).join(', ')}`); return; }
  const systems = {};
  let next = 0;
  const one = async (farm) => {
    const get = client();
    let shop = { system: null, why: 'error' };
    try { shop = await readShop(farm, get); } catch (e) { shop.why = e.message; }
    const kind = shop.system ? `${shop.system}${shop.currency ? ` ${shop.currency}` : ''}` : /currency|shown in/.test(shop.why) ? shop.why : 'none';
    systems[kind] = (systems[kind] ?? 0) + 1;
    if (shop.items) {
      const found = farmPrices(farm, shop.items);
      if (DRY) for (const [k, v] of Object.entries(found)) console.log(`OBS|${k}|${farm.slug}|${v.price}|${v.items}|${v.example.title.slice(0, 70)}|${v.example.option.slice(0, 40)}|${v.example.price}`);
      const prices = Object.fromEntries(Object.entries(found).map(([k, v]) => [k, v.price]));
      if (Object.keys(prices).length) month.shops[farm.slug] = prices;
    }
    const pages = new Map();
    for (const p of posted.filter((x) => x.slug === farm.slug)) {
      let ok = shop.items ? postedInShop(p, shop.items) : null;
      let why = ok === false ? 'price changed' : '';
      if (!ok) { // not in the shop's product list; some farms print the full price only on the page
        if (!pages.has(p.url)) { try { pages.set(p.url, await get(p.url, 'text/html')); } catch (e) { pages.set(p.url, { ok: false, status: e.cause?.code ?? e.message }); } }
        const r = pages.get(p.url);
        ok = r.ok ? postedOnPage(p, r.text) : false;
        why ||= r.ok ? 'price not found on the page' : `page answered ${r.status}`;
      }
      if (ok) month.confirmed.push(keyOf(p));
      else { month.reread.push(keyOf(p)); console.log(`REREAD|${keyOf(p)}|${why}|${p.url}`); }
    }
  };
  await Promise.all(Array.from({ length: WORKERS }, async () => { while (next < farms.length) await one(farms[next++]); }));
  month = mergeMonth(months.find((m) => m.month === month.month), month);
  month.shops = Object.fromEntries(Object.entries(month.shops).sort(([a], [b]) => a.localeCompare(b)));
  month.confirmed.sort();
  month.reread.sort();
  keepMonths([month], posted, slugs);

  console.log('Shops:', JSON.stringify(systems));
  const obs = observations(month, posted);
  for (const p of ALL_PRODUCTS) { const a = average(obs, p, 1); console.log(`AVG|${p}|${a ? `${a.average.toFixed(2)}|${a.low.toFixed(2)} to ${a.high.toFixed(2)}|${a.farms} farms${a.perLb ? `|${a.perLb.average.toFixed(2)} a lb, ${Math.round(a.perLb.lbs)} lb, ${a.perLb.farms} farms` : ''}` : 'none'}`); }
  const last = months.filter((m) => m.month < month.month).at(-1);
  const before = last ? observations(last, posted).length : 0;
  if (before && obs.length < before * 0.6) {
    console.error(`::error::Only ${obs.length} prices read, against ${before} last month. Nothing was saved; the page keeps showing ${last.month}.`);
    process.exit(1);
  }
  if (DRY) { console.log('FILE-START'); console.log(Object.entries(month.shops).map(([k, v]) => `SHOP|${k}|${JSON.stringify(v)}`).join('\n')); console.log(`CONF|${month.confirmed.join(' ')}`); console.log(`RE|${month.reread.join(' ')}`); } else save(month);
}
if (process.argv[1]?.endsWith('collect.mjs')) await main();

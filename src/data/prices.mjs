// Average prices for grass-fed beef and the other foods farms sell, by month.
// Single farms' prices are never shown: pages get an average, the range most
// farms fall in, and how many farms it rests on.
//
// data/prices/YYYY-MM.json  prices read from farms' online shops that month
//                           (scripts/prices/collect.mjs). `hand` keeps a copy of
//                           the hand-read prices that counted, so an old month's
//                           averages stay the same when a price is read again
// data/prices/posted.json   prices read by hand on farms' own pages. One counts
//                           for a month when it was read that month, or when the
//                           collector found the same price still posted.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PRICES_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data/prices');
export const PRICES_URL = '/grass-fed-beef-prices/';
export const MIN_FARMS = 8; // fewer than this nationwide and a product isn't shown
export const MIN_STATE_FARMS = 4;

export const SHARE_PRODUCTS = ['quarter-cow', 'half-cow', 'whole-cow'];
// What the page lists, in order. `sizes` says what was compared with what.
export const GROUPS = [
  { id: 'cuts', title: 'Grass-fed beef by the pound', products: [
    ['ground-beef', 'Ground beef', 'packs of 5 lb or less'], ['stew-meat', 'Stew meat', ''], ['chuck-roast', 'Chuck roast', ''], ['brisket', 'Brisket', ''],
    ['sirloin-steak', 'Sirloin steak', ''], ['strip-steak', 'New York strip steak', ''], ['ribeye', 'Ribeye steak', ''], ['filet', 'Filet mignon', ''],
  ] },
  { id: 'lamb', title: 'Lamb', products: [['ground-lamb', 'Ground lamb', ''], ['lamb-chops', 'Lamb chops', 'rib and loin']] },
  { id: 'chicken-pork-eggs', title: 'Chicken, pork and eggs', products: [
    ['whole-chicken', 'Whole chicken', ''], ['chicken-breast', 'Boneless chicken breast', ''], ['ground-pork', 'Ground pork', ''], ['pork-chops', 'Pork chops', ''], ['bacon', 'Bacon', ''], ['eggs', 'Eggs', 'one dozen'],
  ] },
  { id: 'raw-milk', title: 'Raw milk', products: [['raw-milk', "Raw cow's milk", 'half gallon, without the bottle deposit']] },
];
export const UNIT = { eggs: 'a dozen', 'raw-milk': 'a half gallon' };
export const ALL_PRODUCTS = [...SHARE_PRODUCTS, ...GROUPS.flatMap((g) => g.products.map((p) => p[0]))];

const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const at = (sorted, p) => { const i = (sorted.length - 1) * p; const lo = sorted[Math.floor(i)]; return lo + (sorted[Math.ceil(i)] - lo) * (i % 1); };
export const keyOf = (x) => `${x.slug}/${x.product}`;
export const monthName = (m) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function loadPrices(dir = PRICES_DIR) {
  const months = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^\d{4}-\d{2}\.json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) : [];
  const posted = fs.existsSync(path.join(dir, 'posted.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'posted.json'), 'utf8')) : [];
  return { months, posted };
}

// The hand-read prices that count for a month: read in it, or read earlier and
// found again in it. One read later says nothing about that month.
export function handPrices(month, posted) {
  const confirmed = new Set(month.confirmed ?? []);
  const now = posted.filter((p) => p.read_on.slice(0, 7) === month.month || (confirmed.has(keyOf(p)) && p.read_on.slice(0, 7) < month.month)).map((p) => ({ slug: p.slug, product: p.product, price: mean(p.price), lbs: p.lbs ? mean(p.lbs) : null }));
  const seen = new Set(now.map(keyOf));
  return [...now, ...(month.hand ?? []).filter((h) => !seen.has(keyOf(h)))].sort((x, y) => keyOf(x).localeCompare(keyOf(y)));
}

// One row per farm and product for a month: { slug, product, price, lbs }.
export function observations(month, posted) {
  const hand = handPrices(month, posted);
  const seen = new Set(hand.map(keyOf));
  const shops = Object.entries(month.shops ?? {}).flatMap(([slug, ps]) => Object.entries(ps).map(([product, price]) => ({ slug, product, price, lbs: null })));
  return [...hand, ...shops.filter((o) => !seen.has(keyOf(o)))];
}

// The average for one product, or null when too few farms posted one.
export function average(obs, product, min = MIN_FARMS) {
  const rows = obs.filter((o) => o.product === product);
  if (rows.length < min) return null;
  const prices = rows.map((r) => r.price).sort((a, b) => a - b);
  const weighed = rows.filter((r) => r.lbs);
  return {
    farms: rows.length, average: mean(prices), low: at(prices, 0.25), high: at(prices, 0.75),
    // Only farms that state both a full price and the pounds you take home.
    perLb: weighed.length >= min ? { farms: weighed.length, average: mean(weighed.map((r) => r.price / r.lbs)), lbs: mean(weighed.map((r) => r.lbs)) } : null,
  };
}

// How a product's average moved since the month before, counting only farms read
// in both months, so a change in who posts prices doesn't look like a change in
// price. Null without enough farms in common.
export function change(now, before, product, min = MIN_FARMS) {
  const old = new Map(before.filter((o) => o.product === product).map((o) => [o.slug, o.price]));
  const pairs = now.filter((o) => o.product === product && old.has(o.slug)).map((o) => [o.price, old.get(o.slug)]);
  if (pairs.length < min) return null;
  return { farms: pairs.length, percent: (mean(pairs.map((p) => p[0])) / mean(pairs.map((p) => p[1])) - 1) * 100 };
}

// Each product's averages for every month read, oldest first, for the chart.
// Only months that were read appear; nothing is filled in between them.
export function priceHistory({ months, posted } = loadPrices()) {
  const rows = months.map((m) => ({ month: m.month, obs: observations(m, posted) }));
  return Object.fromEntries(ALL_PRODUCTS.map((p) => [p, rows.map(({ month, obs }) => {
    const a = average(obs, p);
    return a && { month, name: monthName(month), farms: a.farms, average: a.average, low: a.low, high: a.high };
  }).filter(Boolean)]));
}

const readDates = (month, posted) => {
  const hand = posted.map((p) => p.read_on).filter((d) => d.slice(0, 7) === month.month);
  const all = [month.read_from, month.read_to, ...hand].sort();
  return { from: all[0], to: all.at(-1) };
};

// Everything a page needs for the newest month that has been read.
export function priceReport(farms, { months, posted } = loadPrices()) {
  const month = months.at(-1);
  if (!month) return null;
  const known = new Map(farms.map((f) => [f.slug, f]));
  const obs = observations(month, posted).filter((o) => known.has(o.slug));
  const prev = months.length > 1 ? months.at(-2) : null;
  const old = prev ? observations(prev, posted).filter((o) => known.has(o.slug)) : [];
  const products = Object.fromEntries(ALL_PRODUCTS.map((p) => [p, average(obs, p)]).filter(([, a]) => a));
  if (prev) for (const [p, a] of Object.entries(products)) a.change = change(obs, old, p);
  const shown = obs.filter((o) => products[o.product]);
  return {
    month: month.month, name: monthName(month.month), prevName: prev ? monthName(prev.month) : null, ...readDates(month, posted), products,
    farms: new Set(shown.map((o) => o.slug)).size, states: new Set(shown.map((o) => known.get(o.slug).state)).size,
    inState: (abbr) => Object.fromEntries(SHARE_PRODUCTS.map((p) => [p, average(obs.filter((o) => known.get(o.slug).state === abbr), p, MIN_STATE_FARMS)]).filter(([, a]) => a)),
  };
}

export const dollars = (n) => `$${Math.round(n).toLocaleString('en-US')}`; // whole shares
export const cents = (n) => `$${n.toFixed(2)}`; // by the pound, dozen or half gallon
// Shares are rounded to the nearest $10: farms' totals are estimates.
export const shareDollars = (n) => dollars(Math.round(n / 10) * 10);

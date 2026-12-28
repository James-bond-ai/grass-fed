// Prices that farms post for quarter, half and whole beef shares, read from
// each farm's own website (data/bulk-prices.json). Shown on the bulk beef pages
// of the states in test T2 (src/data/tests.mjs, ops/traffic-tests.md).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { daysSince } from './format.mjs';
import { PRICED_STATES } from './tests.mjs';

const FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data/bulk-prices.json');
export const PRICE_MAX_AGE = 90; // days; older prices leave the page until someone rechecks them
export const SHARES = ['eighth', 'quarter', 'half', 'whole'];
export const BASES = { flat: '', hanging: '/lb hanging', live: '/lb live', packaged: '/lb packaged', unstated: '/lb' };

export const loadBulkPrices = () => JSON.parse(fs.readFileSync(FILE, 'utf8'));

export const money = (n) => `$${n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const perLb = (n) => `$${n.toFixed(2)}`;

export function priceText(s) {
  const show = s.basis === 'flat' ? money : perLb;
  return `${show(s.price)}${s.price_high ? ` to ${show(s.price_high)}` : ''}${BASES[s.basis]}`;
}

// The line under a price: the farm's weight and total, and for a flat price
// with a stated packaged weight, what that comes to per pound.
export function priceDetail(s) {
  const out = [];
  if (s.total) out.push(s.total[0] === s.total[1] ? `about ${money(Math.round(s.total[0]))} in all` : `about ${money(s.total[0])} to ${money(s.total[1])} in all`);
  if (s.lbs) out.push(`about ${s.lbs} lb`);
  if (s.weight) out.push(s.weight);
  if (s.basis === 'flat' && s.lbs && !s.price_high) out.push(`works out to ${perLb(s.price / s.lbs)}/lb`);
  return out.join(', ');
}

// Lowest and highest total a buyer would pay for one share size, across farms
// that post or estimate a total. Leaves out farms not taking orders and price
// lists that are marked with an old date.
export function totalRange(rows, share) {
  const totals = rows
    .filter(({ prices }) => !prices.closed && !prices.dated)
    .map(({ prices }) => prices.shares[share])
    .map((s) => (!s ? null : s.total ?? (s.basis === 'flat' ? [s.price, s.price_high ?? s.price] : null)))
    .filter(Boolean);
  if (!totals.length) return null;
  return { farms: totals.length, low: Math.round(Math.min(...totals.map((t) => t[0]))), high: Math.round(Math.max(...totals.map((t) => t[1]))) };
}

// The priced farms among the ones a page lists. Null when the state isn't in
// the test, or too few prices are fresh enough to be worth a table.
export function pricedFarms(stateSlug, farms, all = loadBulkPrices()) {
  if (!PRICED_STATES.includes(stateSlug)) return null;
  const rows = farms.filter((f) => all[f.slug] && daysSince(all[f.slug].checked_on) <= PRICE_MAX_AGE).map((f) => ({ farm: f, prices: all[f.slug] }));
  if (rows.length < 5) return null;
  // Farms with a total for a half first, cheapest first, then the rest; farms
  // not taking orders and dated price lists go last.
  const key = ({ prices: p }) => {
    const h = p.shares.half;
    const total = h?.total?.[0] ?? (h?.basis === 'flat' ? h.price : Infinity);
    return [p.closed || p.dated ? 1 : 0, total];
  };
  rows.sort((a, b) => key(a)[0] - key(b)[0] || key(a)[1] - key(b)[1] || a.farm.farm_name.localeCompare(b.farm.farm_name));
  return {
    rows,
    unpriced: farms.filter((f) => !all[f.slug]),
    checked: rows.map((r) => r.prices.checked_on).sort()[0],
    half: totalRange(rows, 'half'),
    quarter: totalRange(rows, 'quarter'),
  };
}

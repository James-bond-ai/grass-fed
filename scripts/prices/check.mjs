// Checks data/prices/. Called by scripts/validate.mjs.
import { ALL_PRODUCTS, SHARE_PRODUCTS, keyOf } from '../../src/data/prices.mjs';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
// What a real total can be. A lower figure is usually a deposit.
const TOTAL = { 'quarter-cow': [500, 4000], 'half-cow': [1000, 7500], 'whole-cow': [2000, 14000], 'raw-milk': [1.5, 20] };

export function checkPrices({ months, posted }, farms, today) {
  const errors = [];
  const warnings = [];
  const known = new Set(farms.map((f) => f.slug));
  const keys = new Set();
  for (const p of posted) {
    const k = keyOf(p);
    const e = (m) => errors.push(`posted.json ${k}: ${m}`);
    if (!known.has(p.slug)) e('no farm with this slug');
    if (keys.has(k)) e('listed twice');
    keys.add(k);
    const [lo, hi] = TOTAL[p.product] ?? [];
    if (lo == null) { e(`product must be one of ${Object.keys(TOTAL).join(', ')}`); continue; }
    if (!Array.isArray(p.price) || !p.price.length || p.price.length > 2 || p.price.some((v) => typeof v !== 'number' || v < lo || v > hi) || p.price[1] < p.price[0]) e(`price should be [total] or [low, high] in dollars, ${lo} to ${hi}; is it a deposit?`);
    if (p.lbs && (!SHARE_PRODUCTS.includes(p.product) || p.lbs.some((v) => v < 40 || v > 700))) e('lbs should be the packaged pounds the farm states');
    if (!Array.isArray(p.find) || !p.find.length) e('needs find: the price as the page prints it');
    if (!/^https?:\/\/\S+\.\S+/.test(p.url ?? '')) e("needs url, the farm's own page with the price");
    if (!DATE.test(p.read_on ?? '') || p.read_on > today) e('read_on must be a past date, YYYY-MM-DD');
  }
  for (const m of months) {
    if (![m.read_from, m.read_to].every((d) => DATE.test(d ?? '') && d.slice(0, 7) === m.month)) errors.push(`${m.month}.json: read_from and read_to must be dates in that month`);
    for (const [slug, ps] of Object.entries(m.shops ?? {})) for (const [p, v] of Object.entries(ps)) if (!ALL_PRODUCTS.includes(p) || !(v > 0 && v < 200)) errors.push(`${m.month}.json: ${slug} ${p} ${v} is not a price per pound, dozen or half gallon`);
  }
  const last = months.at(-1);
  if (last) {
    const age = Math.floor((Date.parse(today) - Date.parse(last.read_to)) / 86400000);
    if (age > 40) warnings.push(`average prices are from ${last.month}, ${age} days ago; the monthly "Average prices" run may have failed`);
    const left = (last.reread ?? []).filter((k) => !posted.some((p) => keyOf(p) === k && p.read_on.slice(0, 7) === last.month));
    if (left.length) warnings.push(`${left.length} hand-read prices changed or could not be found in ${last.month}; the Verifier rereads them: ${left.slice(0, 6).join(', ')}${left.length > 6 ? ' and more' : ''}`);
  }
  return { errors, warnings };
}

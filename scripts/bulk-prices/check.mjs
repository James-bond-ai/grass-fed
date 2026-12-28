// Checks data/bulk-prices.json. Called by scripts/validate.mjs.
import { SHARES, BASES, PRICE_MAX_AGE } from '../../src/data/bulk-prices.mjs';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const FINISH = ['grass-finished', 'grain-finished', 'not-stated'];
// A plausible price per pound, and a plausible total for each share size.
const PER_LB = [2, 40];
const TOTAL = { eighth: [250, 2500], quarter: [500, 4500], half: [1000, 8500], whole: [2000, 16000] };
export const RECHECK_AFTER = 60;

export function checkBulkPrices(all, farms, today) {
  const errors = [];
  const warnings = [];
  const bySlug = new Map(farms.map((f) => [f.slug, f]));
  for (const [slug, p] of Object.entries(all)) {
    const e = (m) => errors.push(`${slug}: ${m}`);
    const f = bySlug.get(slug);
    if (!f) { e('no farm with this slug'); continue; }
    if (f.listing_status !== 'published') warnings.push(`${slug}: the farm is not published, so its prices are not shown`);
    else if (!f.bulk_shares) warnings.push(`${slug}: has share prices but bulk_shares is false`);
    if (!DATE.test(p.checked_on ?? '') || p.checked_on > today) e('checked_on must be a past date, YYYY-MM-DD');
    else {
      const age = Math.floor((Date.parse(today) - Date.parse(p.checked_on)) / 86400000);
      if (age > RECHECK_AFTER) warnings.push(`${slug}: share prices are ${age} days old; they leave the page after ${PRICE_MAX_AGE}`);
    }
    if (!FINISH.includes(p.finish)) e(`finish must be one of ${FINISH.join(', ')}`);
    if (/\u2014/.test(JSON.stringify(p))) e('contains an em dash');
    if (p.closed != null && (typeof p.closed !== 'string' || !p.closed.trim() || p.closed.length > 40)) e('closed should be a few words saying why, 40 characters or fewer');
    const shares = Object.entries(p.shares ?? {});
    if (!shares.length) e('no shares');
    for (const [name, s] of shares) {
      if (!SHARES.includes(name)) { e(`unknown share "${name}"`); continue; }
      if (!(s.basis in BASES)) { e(`${name}: basis must be one of ${Object.keys(BASES).join(', ')}`); continue; }
      const [lo, hi] = s.basis === 'flat' ? TOTAL[name] : PER_LB;
      for (const v of [s.price, s.price_high].filter((x) => x != null)) if (typeof v !== 'number' || v < lo || v > hi) e(`${name}: ${v} is outside ${lo} to ${hi} for a ${s.basis} price; is it a deposit or the wrong basis?`);
      if (s.price_high != null && s.price_high <= s.price) e(`${name}: price_high must be more than price`);
      if (s.total && (s.total.length !== 2 || s.total[0] > s.total[1] || s.total[0] < TOTAL[name][0] || s.total[1] > TOTAL[name][1])) e(`${name}: total should be [low, high] in dollars for the whole share`);
      if (!/^https?:\/\/\S+\.\S+/.test(s.source_url ?? '')) e(`${name}: needs source_url, the farm's own page with the price`);
    }
  }
  return { errors, warnings };
}

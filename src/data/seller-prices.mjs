// Prices of national sellers that guides show (data/prices/sellers.json), and
// the day each was last read on the seller's own page.
import fs from 'node:fs';
import path from 'node:path';
import { PRICES_DIR } from './prices.mjs';

export const SELLERS_FILE = path.join(PRICES_DIR, 'sellers.json');
export const loadSellerPrices = (file = SELLERS_FILE) => JSON.parse(fs.readFileSync(file, 'utf8'));
export const PACES = { monthly: 'every month', weekly: 'every week' };
export const showsPrice = (text) => /\$\d/.test(text ?? '');

// When a guide's seller prices were read: { from, to }, or null if it has none.
export function readOn(guide, { pages } = loadSellerPrices()) {
  const dates = pages.filter((p) => p.guide === guide).map((p) => p.read_on).sort();
  return dates.length ? { from: dates[0], to: dates.at(-1) } : null;
}

// The Compliance agent runs on Mondays, so "monthly" means its first run in a month.
export function recheckDue({ pace, last_recheck: last }, today) {
  if (!last) return true;
  return pace === 'weekly' ? last < today : last.slice(0, 7) < today.slice(0, 7);
}

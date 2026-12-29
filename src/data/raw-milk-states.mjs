// One page per state answering "is raw milk legal in {state}?"
// (data/raw-milk-states.json, shown at /raw-milk/{state}/, test T4 in
// ops/traffic-tests.md). Every statement was read at the state's own source on
// the "checked" date. Add a state only when its own law or agency page has been
// read. The 50-state guide stays the place for states without a page.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STATES } from './states.mjs';
import { daysSince } from './format.mjs';

const FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data/raw-milk-states.json');
// The Compliance agent rereads a state's sources by its recheck_on date. Past
// this age the page itself tells readers it's due.
export const STALE_DAYS = 120;
export const OK = { yes: 'Yes', no: 'No', limited: 'With limits', unclear: 'Not clear' };

export const loadRawMilkStates = () => JSON.parse(fs.readFileSync(FILE, 'utf8'));
export const rawMilkPath = (slug) => `/raw-milk/${slug}/`;

// The states that have a page, in alphabetical order.
export function rawMilkStatePages(all = loadRawMilkStates()) {
  return STATES.filter((s) => all[s.slug]).sort((a, b) => a.name.localeCompare(b.name));
}
export const hasRawMilkPage = (abbr, all = loadRawMilkStates()) => {
  const s = STATES.find((x) => x.abbr === abbr);
  return !!s && !!all[s.slug];
};
export const rawMilkStale = (entry) => daysSince(entry.checked) > STALE_DAYS;
export const sellsRawMilk = (f) => (f.dairy_products ?? []).includes('raw-milk');

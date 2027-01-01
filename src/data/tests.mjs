// Traffic tests: which pages get a change, which stay as they were, and when.
//
// Two things read this file, so the site and the scoreboard can never disagree
// about which page is in which group:
//   - the pages under test, to decide what to show
//   - the daily Search Console job (scripts/search/gsc.mjs), which adds up
//     Google clicks, impressions and position for each group and writes
//     ops/traffic-tests-results.md
//
// The reasons, success measures and decisions are in ops/traffic-tests.md.
// Plain Node, so scripts and pages can both load it.
import { loadSourcedFarms } from './farms.mjs';

// Splits pages into two halves by their address. The same address always lands
// in the same half, and farms added later are split the same way.
export function half(slug, salt) {
  let h = 2166136261;
  for (const c of `${salt}:${slug}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  h ^= h >>> 15;
  return (Math.imul(h, 2246822507) >>> 0) % 2;
}

const farmSlug = (path) => path.match(/^\/farm\/([^/]+)\/?$/)?.[1] ?? null;
const bulkState = (path) => path.match(/^\/bulk-beef\/([^/]+)\/?$/)?.[1] ?? null;

// ---- T1: farm pages people find by name ------------------------------------
export const FARM_PAGE_SALT = 't1-57';
// Many farms across the country share these two names, so most people searching
// them want a different farm. They get the new page but are counted apart,
// because they bring many impressions that no title could turn into clicks.
export const SHARED_NAME_FARMS = ['freedom-farm-sc', 'hidden-creek-farm'];
// Farms in the "Sourced from other farms" category have their own page text, so
// they are left out of the test and of both groups.
const sourced = new Set(loadSourcedFarms().map((f) => f.slug));
export const newFarmPage = (slug) => !sourced.has(slug) && (SHARED_NAME_FARMS.includes(slug) || half(slug, FARM_PAGE_SALT) === 1);
const inFarmTest = (slug) => !!slug && !sourced.has(slug) && !SHARED_NAME_FARMS.includes(slug);

// ---- T2: average share prices on bulk beef state pages ----------------------
export const PRICED_STATES = ['florida', 'texas'];

// ---- T4: raw milk state pages are listed in data/raw-milk-states.json --------

// start: the first full day the change was live. Everything Google recorded
// before it is the "before" period. judge: the first day to decide on.
export const TESTS = [
  {
    id: 'T1',
    name: 'Farm pages that say what the farm sells',
    start: '2026-12-29',
    judge: '2027-02-01',
    compare: 'ctr',
    groups: [
      { name: 'New farm page', role: 'changed', match: (p) => inFarmTest(farmSlug(p)) && newFarmPage(farmSlug(p)) },
      { name: 'Old farm page', role: 'comparison', match: (p) => inFarmTest(farmSlug(p)) && !newFarmPage(farmSlug(p)) },
      { name: 'Farms with a widely shared name (new page)', role: 'apart', match: (p) => SHARED_NAME_FARMS.includes(farmSlug(p)) },
    ],
  },
  {
    id: 'T2',
    name: 'Average share prices on the Florida and Texas bulk beef pages',
    start: '2027-01-02', // restarted: single farms' prices became averages on January 1
    judge: '2027-02-15',
    compare: 'position',
    groups: [
      { name: 'Florida, with averages', role: 'changed', match: (p) => bulkState(p) === 'florida' },
      { name: 'Texas, with averages', role: 'changed', match: (p) => bulkState(p) === 'texas' },
      { name: 'Other states, no prices', role: 'comparison', match: (p) => { const s = bulkState(p); return !!s && !PRICED_STATES.includes(s); } },
    ],
  },
  {
    id: 'T4',
    name: 'A raw milk answer page for each of eight states',
    start: '2026-12-30',
    judge: '2027-02-15',
    compare: 'position',
    groups: [
      { name: 'Raw milk state pages', role: 'changed', match: (p) => /^\/raw-milk\/[^/]+\/?$/.test(p) },
      { name: 'The 50-state raw milk guide', role: 'comparison', match: (p) => /^\/guides\/raw-milk-laws-by-state\/?$/.test(p) },
    ],
  },
  {
    id: 'T6',
    name: 'One page of average grass-fed prices by month',
    start: '2027-01-02',
    judge: '2027-02-22',
    compare: 'position',
    groups: [
      { name: 'Average price page', role: 'changed', match: (p) => /^\/grass-fed-beef-prices\/?$/.test(p) },
      { name: 'The two share size guides', role: 'comparison', match: (p) => /^\/guides\/(how-to-buy-a-quarter-cow|quarter-vs-half-vs-whole-cow)\/?$/.test(p) },
    ],
  },
];

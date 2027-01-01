// Last-changed dates for the sitemap, so Google recrawls pages that changed
// first. Farm pages use the farm's last verification date, state and city
// pages the newest verification among the farms listed there, and guides their
// "updated" date. Pages not covered here get no lastmod.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { STATES, sellsDairy } from './states.mjs';
import { sellsBulkBeef } from './bulk.mjs';
import { priceReport, PRICES_URL } from './prices.mjs';
import { loadPublishedFarms, loadListedFarms, loadSourcedFarms } from './farms.mjs';
import { nearPages } from './near.mjs';
import { TESTS, newFarmPage, PRICED_STATES } from './tests.mjs';
import { loadRawMilkStates, rawMilkPath } from './raw-milk-states.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ARTICLES = path.join(ROOT, 'src', 'content', 'articles');
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const newest = (dates) => dates.filter((d) => DATE.test(d ?? '')).sort().at(-1);

export function lastmodByPath() {
  const out = new Map();
  const farms = loadPublishedFarms();
  for (const f of loadListedFarms()) if (DATE.test(f.last_verified_at ?? '')) out.set(`/farm/${f.slug}/`, f.last_verified_at);
  // Farm pages rewritten for test T1 changed on the day it went live.
  const t1 = TESTS.find((t) => t.id === 'T1')?.start;
  for (const f of farms) if (t1 && newFarmPage(f.slug)) out.set(`/farm/${f.slug}/`, newest([f.last_verified_at, t1]));
  const prices = priceReport(farms);
  if (prices) out.set(PRICES_URL, prices.to);
  for (const s of STATES) {
    const here = farms.filter((f) => f.state === s.abbr);
    const all = newest(here.map((f) => f.last_verified_at));
    if (all) out.set(`/farms/${s.slug}/`, all);
    if (prices && PRICED_STATES.includes(s.slug)) out.set(`/bulk-beef/${s.slug}/`, newest([prices.to, ...here.filter(sellsBulkBeef).map((f) => f.last_verified_at)]));
    const dairy = newest(here.filter(sellsDairy).map((f) => f.last_verified_at));
    if (dairy) out.set(`/dairy/${s.slug}/`, dairy);
  }
  for (const [slug, e] of Object.entries(loadRawMilkStates())) out.set(rawMilkPath(slug), e.checked);
  const sourced = newest(loadSourcedFarms().map((f) => f.last_verified_at));
  if (sourced) out.set('/sourced/', sourced);
  for (const p of nearPages()) {
    const d = newest([...p.beef, ...p.other].map((x) => x.farm.last_verified_at));
    if (d) out.set(`/near/${p.slug}/`, d);
  }
  if (fs.existsSync(ARTICLES)) {
    for (const file of fs.readdirSync(ARTICLES).filter((n) => n.endsWith('.md'))) {
      const fm = fs.readFileSync(path.join(ARTICLES, file), 'utf8').match(/^---\n([\s\S]*?)\n---/)?.[1];
      if (!fm) continue;
      try {
        const updated = String(parseYaml(fm).updated ?? '').slice(0, 10);
        if (DATE.test(updated)) out.set(`/guides/${file.replace(/\.md$/, '')}/`, updated);
      } catch {
        // validate.mjs reports bad frontmatter
      }
    }
  }
  return out;
}

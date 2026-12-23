// Weekly count of clicks from grassfed.food to each farm's own website, run by
// .github/workflows/traffic.yml right after the traffic pull.
//
// Reads Google Analytics 4 outbound clicks (the "click" event that enhanced
// measurement records when a visitor follows a link to another site, with the
// link's address in linkUrl), matches each address to the farm listing whose
// website or ordering page it points at, and rewrites ops/farm-clicks.md with
// the last 7 days, the last 28 days and all time, top farms first. The Monday
// Monitor report copies the top 10 from there.
//
// Uses the same GA4_CREDENTIALS secret and GA4_PROPERTY_ID variable as the
// traffic pull; without them it logs why and changes nothing. linkUrl is a
// built-in GA4 dimension, so nothing has to be registered in GA4 Admin, and
// past months fill in as far back as Google Analytics recorded outbound clicks.
import fs from 'node:fs';
import { accessToken, runReport } from './ga4.mjs';
import { buildMatcher, countClicks, describe, render, iso, TOP_N } from './clicks.mjs';
import { loadAllFarms } from '../../src/data/farms.mjs';

const FILE = 'ops/farm-clicks.md';
const SINCE = '2025-01-01'; // before the site's first traffic, so "all time" is everything GA4 holds

export async function pull({ key, property, today = new Date(), fetchImpl = fetch }) {
  const through = iso(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 1)));
  const dateRanges = [{ startDate: SINCE, endDate: through }];
  const token = await accessToken(key, fetchImpl);
  const [clicks, events] = await Promise.all([
    runReport(property, token, {
      dateRanges,
      dimensions: [{ name: 'date' }, { name: 'linkUrl' }],
      metrics: [{ name: 'eventCount' }],
      dimensionFilter: { filter: { fieldName: 'eventName', stringFilter: { matchType: 'EXACT', value: 'click' } } },
      limit: 100000,
    }, fetchImpl),
    // Event names and counts, only for the job log, so a run shows whether
    // outbound click tracking is on at all.
    runReport(property, token, { dateRanges, dimensions: [{ name: 'eventName' }], metrics: [{ name: 'eventCount' }], limit: 200 }, fetchImpl),
  ]);
  return { clicks, events, throughDate: through };
}

async function main() {
  const raw = process.env.GA4_CREDENTIALS?.trim();
  const property = process.env.GA4_PROPERTY_ID?.trim();
  if (!raw || !property) {
    const missing = [!raw && 'GA4_CREDENTIALS secret', !property && 'GA4_PROPERTY_ID variable'].filter(Boolean).join(' and ');
    console.log(`Not set on the repository: ${missing}. Skipping the farm clicks pull; nothing was changed.`);
    return;
  }
  if (!/^\d+$/.test(property)) throw new Error(`GA4_PROPERTY_ID should be the numeric property ID, not "${property}".`);
  let key;
  try {
    key = JSON.parse(raw);
  } catch {
    throw new Error('GA4_CREDENTIALS is not valid JSON.');
  }

  const { clicks, events, throughDate } = await pull({ key, property });
  console.log('Events recorded since 2025 (name: count):');
  for (const r of events) console.log(`  ${r.dimensionValues[0].value}: ${r.metricValues[0].value}`);
  if (!events.some((r) => r.dimensionValues[0].value === 'click')) {
    console.log('No outbound "click" events at all. Check that Enhanced measurement > Outbound clicks is on for the web data stream in GA4 Admin.');
  }

  const farms = loadAllFarms();
  const counted = countClicks(clicks, buildMatcher(farms), throughDate);
  const ranked = describe(counted.ranked, farms);
  const after = render({ ...counted, ranked }, throughDate);
  console.log(`Clicks to farm sites through ${throughDate}: ${counted.totals.week} in 7 days, ${counted.totals.month} in 28 days, ${counted.totals.all} all time, across ${ranked.length} farms; ${counted.other.all} clicks to other outside sites.`);
  const hosts = [...counted.otherHosts].sort((a, b) => b[1] - a[1]).slice(0, 10);
  if (hosts.length) console.log(`Other outside sites clicked: ${hosts.map(([h, n]) => `${h} ${n}`).join(', ')}`);
  for (const [i, r] of ranked.slice(0, TOP_N).entries()) console.log(`  ${i + 1}. ${r.name} (${r.state}): ${r.week} / ${r.month} / ${r.all}`);

  const before = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8') : '';
  if (after === before) {
    console.log(`${FILE} is already up to date.`);
  } else {
    fs.writeFileSync(FILE, after);
    console.log(`Updated ${FILE} with clicks through ${throughDate}.`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

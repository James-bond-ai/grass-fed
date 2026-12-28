// Daily Google Search Console pull, run by .github/workflows/search.yml.
//
// Reads clicks, impressions, CTR and average position for the last 16 months
// by day, plus the top pages and searches of the last 28 days, and rewrites
// ops/search.md, which the daily update and the Monday Monitor report read.
//
// Needs two things set on the repository:
//   GA4_CREDENTIALS  secret: the same read-only service account key the GA4
//                    job uses. Its email must be added as a user (Restricted
//                    is enough) on the Search Console property, and the
//                    Google Search Console API must be turned on in its
//                    Cloud project.
//   GSC_SITE_URL     variable: the property exactly as Search Console names
//                    it, "sc-domain:grassfed.food" for a domain property or
//                    "https://grassfed.food/" for a URL-prefix property.
// Without either, the job logs why and changes nothing.
//
// Uses only Node's built-in fetch and crypto, so there is nothing to install.
import fs from 'node:fs';
import { accessToken } from '../traffic/ga4.mjs';
import { render, iso, addDays } from './report.mjs';

const FILE = 'ops/search.md';
const SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
const LAG_DAYS = 3;

export function checkSite(site) {
  if (/^sc-domain:[a-z0-9.-]+$/i.test(site) || /^https?:\/\/[^\s/]+\/$/.test(site)) return site;
  throw new Error(`GSC_SITE_URL should be "sc-domain:grassfed.food" for a domain property or "https://grassfed.food/" (with the final slash) for a URL-prefix property, not "${site}".`);
}

async function query(site, token, request, fetchImpl) {
  const res = await fetchImpl(`https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ type: 'web', ...request }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const hint = res.status === 403
      ? ' Check that the service account email is added as a user on this Search Console property, that GSC_SITE_URL matches the property name exactly, and that the Google Search Console API is turned on for its Cloud project.'
      : '';
    throw new Error(`Search Console query failed (${res.status}): ${body.error?.message || 'no details'}.${hint}`);
  }
  return body.rows ?? [];
}

export async function pull({ key, site, today = new Date(), fetchImpl = fetch }) {
  const through = iso(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - LAG_DAYS)));
  const [y, m] = through.split('-').map(Number);
  const from = iso(new Date(Date.UTC(y, m - 16, 1))); // Search Console keeps 16 months
  const recent = { startDate: addDays(through, -27), endDate: through };
  const token = await accessToken(key, fetchImpl, SCOPE);
  const [dateRows, queryRows, pageRows] = await Promise.all([
    query(site, token, { startDate: from, endDate: through, dimensions: ['date'], rowLimit: 1000 }, fetchImpl),
    query(site, token, { ...recent, dimensions: ['query'], rowLimit: 1000 }, fetchImpl),
    query(site, token, { ...recent, dimensions: ['page'], rowLimit: 1000 }, fetchImpl),
  ]);
  return { throughDate: through, dateRows, queryRows, pageRows };
}

async function main() {
  const raw = process.env.GA4_CREDENTIALS?.trim();
  const siteVar = process.env.GSC_SITE_URL?.trim();
  if (!raw || !siteVar) {
    const missing = [!raw && 'GA4_CREDENTIALS secret', !siteVar && 'GSC_SITE_URL variable'].filter(Boolean).join(' and ');
    console.log(`Not set on the repository: ${missing}. Skipping the Search Console pull; nothing was changed.`);
    return;
  }
  const site = checkSite(siteVar);
  let key;
  try {
    key = JSON.parse(raw);
  } catch {
    throw new Error('GA4_CREDENTIALS is not valid JSON. Paste the whole service account key file into the secret.');
  }
  if (!key.client_email || !key.private_key) throw new Error('GA4_CREDENTIALS is missing client_email or private_key.');

  const data = await pull({ key, site });
  if (!data.dateRows.length) {
    console.log(`Search Console returned no data for ${site} through ${data.throughDate}; ${FILE} left as is. A newly verified property can take a few days to show data.`);
    return;
  }
  fs.writeFileSync(FILE, render({ site, generated: iso(new Date()), ...data }));
  const clicks = data.dateRows.reduce((n, r) => n + r.clicks, 0);
  const impressions = data.dateRows.reduce((n, r) => n + r.impressions, 0);
  console.log(`Updated ${FILE}: ${data.dateRows.length} days through ${data.throughDate}, ${clicks} clicks, ${impressions} impressions, ${data.queryRows.length} searches and ${data.pageRows.length} pages in the last 28 days.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

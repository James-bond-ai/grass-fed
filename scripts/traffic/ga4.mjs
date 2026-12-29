// Daily Google Analytics 4 traffic pull, run by .github/workflows/traffic.yml.
//
// Reads monthly sessions, pageviews and the share of sessions from the US, UK,
// Canada, Australia and New Zealand for the last 13 months, and writes them to
// the table in ops/traffic.md, which the Monitor agent reads for the
// Mediavine and Raptive check. Below the table it writes the last 7 days
// against the 7 before, the last 14 days one by one, the channels visits came
// from and search visits by search engine, which the daily update reads.
//
// Needs two things set on the repository:
//   GA4_CREDENTIALS  secret: the JSON key of a read-only Google Cloud service
//                    account that has Viewer access on the GA4 property
//   GA4_PROPERTY_ID  variable: the numeric GA4 property ID (not the G- ID)
// Without either, the job logs why and changes nothing.
//
// Uses only Node's built-in fetch and crypto, so there is nothing to install.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { summarize, mergeTable, daily, recentSection, mergeRecent, SEARCH_CHANNEL } from './table.mjs';

const FILE = 'ops/traffic.md';
const SCOPE = 'https://www.googleapis.com/auth/analytics.readonly';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

const b64url = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');

// Signs a service-account assertion and trades it for a short-lived access token.
// The Search Console job reuses this with its own read-only scope.
export async function accessToken(key, fetchImpl = fetch, scope = SCOPE) {
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64url({ alg: 'RS256', typ: 'JWT' })}.${b64url({
    iss: key.client_email, scope, aud: key.token_uri || TOKEN_URL, iat: now, exp: now + 3600,
  })}`;
  const signature = crypto.sign('RSA-SHA256', Buffer.from(unsigned), key.private_key).toString('base64url');
  const res = await fetchImpl(key.token_uri || TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) {
    throw new Error(`Google sign-in for ${key.client_email} failed (${res.status}): ${body.error_description || body.error || 'no token returned'}`);
  }
  return body.access_token;
}

export async function runReport(property, token, request, fetchImpl) {
  const res = await fetchImpl(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(request),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const hint = res.status === 403
      ? ' Check that the service account email is added as a Viewer on this GA4 property and that the Google Analytics Data API is turned on for its Cloud project.'
      : '';
    throw new Error(`GA4 report failed (${res.status}): ${body.error?.message || 'no details'}.${hint}`);
  }
  return body.rows ?? [];
}

const iso = (d) => d.toISOString().slice(0, 10);

export async function pull({ key, property, today = new Date(), fetchImpl = fetch }) {
  const through = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - 1));
  const from = new Date(Date.UTC(through.getUTCFullYear(), through.getUTCMonth() - 12, 1));
  const dateRanges = [{ startDate: iso(from), endDate: iso(through) }];
  const token = await accessToken(key, fetchImpl);
  const recentRanges = [{ startDate: iso(new Date(through.getTime() - 27 * 86400000)), endDate: iso(through) }];
  const perDay = (dimension, metrics, filter) => runReport(property, token, {
    dateRanges: recentRanges,
    dimensions: [{ name: 'date' }, ...(dimension ? [{ name: dimension }] : [])],
    metrics: metrics.map((name) => ({ name })),
    limit: 10000,
    ...(filter && { dimensionFilter: { filter } }),
  }, fetchImpl);
  const [totals, byCountry, dayTotals, dayCountries, dayChannels, dayEngines] = await Promise.all([
    runReport(property, token, { dateRanges, dimensions: [{ name: 'yearMonth' }], metrics: [{ name: 'sessions' }, { name: 'screenPageViews' }], limit: 100 }, fetchImpl),
    runReport(property, token, { dateRanges, dimensions: [{ name: 'yearMonth' }, { name: 'countryId' }], metrics: [{ name: 'sessions' }], limit: 10000 }, fetchImpl),
    perDay(null, ['sessions', 'screenPageViews']),
    perDay('countryId', ['sessions']),
    perDay('sessionDefaultChannelGroup', ['sessions']),
    perDay('sessionSource', ['sessions'], { fieldName: 'sessionDefaultChannelGroup', stringFilter: { matchType: 'EXACT', value: SEARCH_CHANNEL } }),
  ]);
  return { summaries: summarize(totals, byCountry), days: daily(dayTotals, dayCountries, dayChannels, dayEngines), throughDate: iso(through) };
}

async function main() {
  const raw = process.env.GA4_CREDENTIALS?.trim();
  const property = process.env.GA4_PROPERTY_ID?.trim();
  if (!raw || !property) {
    const missing = [!raw && 'GA4_CREDENTIALS secret', !property && 'GA4_PROPERTY_ID variable'].filter(Boolean).join(' and ');
    console.log(`Not set on the repository: ${missing}. Skipping the traffic pull; nothing was changed.`);
    return;
  }
  if (!/^\d+$/.test(property)) {
    throw new Error(`GA4_PROPERTY_ID should be the numeric property ID from GA4 Admin > Property details, not "${property}".`);
  }
  let key;
  try {
    key = JSON.parse(raw);
  } catch {
    throw new Error('GA4_CREDENTIALS is not valid JSON. Paste the whole service account key file into the secret.');
  }
  if (!key.client_email || !key.private_key) throw new Error('GA4_CREDENTIALS is missing client_email or private_key.');

  const { summaries, days, throughDate } = await pull({ key, property });
  if (!summaries.length) {
    console.log(`GA4 returned no traffic for property ${property} in the last 13 months; ${FILE} left as is.`);
    return;
  }
  const before = fs.readFileSync(FILE, 'utf8');
  const after = mergeRecent(mergeTable(before, summaries, throughDate), recentSection(days, throughDate));
  for (const s of summaries) console.log(`${s.month}: ${s.sessions} sessions, ${s.pageviews} pageviews, ${s.target} sessions from US/UK/CA/AU/NZ`);
  if (after === before) {
    console.log(`${FILE} is already up to date.`);
  } else {
    fs.writeFileSync(FILE, after);
    console.log(`Updated ${FILE} with data through ${throughDate}.`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

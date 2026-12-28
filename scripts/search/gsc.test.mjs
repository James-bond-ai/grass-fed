// Run with: node --test scripts/search/gsc.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { byMonth, windows, lastDays, nearMisses, render, pathOf } from './report.mjs';
import { pull, checkSite } from './gsc.mjs';

const r = (key, clicks, impressions, position) => ({ keys: [key], clicks, impressions, ctr: impressions ? clicks / impressions : 0, position });

// 60 days ending Dec 19: 1 click and 10 impressions a day before Nov 22, then 3 and 20.
const DATES = [];
for (let i = 59; i >= 0; i--) {
  const d = new Date(Date.UTC(2026, 11, 19 - i)).toISOString().slice(0, 10);
  DATES.push(d >= '2026-11-22' ? r(d, 3, 20, 12) : r(d, 1, 10, 20));
}
const QUERIES = [
  r('grass fed beef near me', 4, 300, 14.2),
  r('bulk beef texas', 6, 120, 6.1),
  r('raw milk | oregon', 0, 90, 9.5),
  r('half cow price', 1, 400, 31),
];
const PAGES = [r('https://grassfed.food/states/texas/', 7, 200, 9), r('https://grassfed.food/', 2, 50, 4)];

test('byMonth weights position by impressions', () => {
  const months = byMonth([r('2026-11-01', 1, 10, 10), r('2026-11-02', 1, 30, 2), r('2026-12-01', 0, 5, 7)]);
  assert.deepEqual(months.map((m) => [m.month, m.clicks, m.impressions, m.posSum / m.impressions]), [['2026-11', 2, 40, 4], ['2026-12', 0, 5, 7]]);
});

test('windows splits the last 28 days from the 28 before', () => {
  const w = windows(DATES, '2026-12-19');
  assert.equal(w.current.from, '2026-11-22');
  assert.equal(w.previous.to, '2026-11-21');
  assert.equal(w.previous.from, '2026-10-25');
  assert.equal(w.current.clicks, 84);
  assert.equal(w.previous.clicks, 28);
});

test('lastDays compares equal windows', () => {
  const w = lastDays(DATES, '2026-12-19');
  assert.deepEqual([w.current.from, w.current.to, w.previous.from, w.previous.to], ['2026-12-13', '2026-12-19', '2026-12-06', '2026-12-12']);
  assert.deepEqual([w.current.clicks, w.previous.clicks], [21, 21]);
});

test('render says when the week before has no full data', () => {
  const some = DATES.filter((d) => d.keys[0] >= '2026-12-16');
  const out = render({ site: 'sc-domain:grassfed.food', throughDate: '2026-12-19', dateRows: some, queryRows: [], pageRows: [], generated: '2026-12-22' });
  assert.match(out, /\| Clicks \| 12 \| 0 \| not comparable \|/);
  assert.match(out, /starts Dec 16/);
  assert.equal((out.split('## By day, last 14 days')[1].split('## By month')[0].match(/\| Dec \d+ \|/g) || []).length, 4);
});

test('nearMisses keeps positions 8 to 20, most seen first', () => {
  assert.deepEqual(nearMisses(QUERIES).map((q) => q.keys[0]), ['grass fed beef near me', 'raw milk | oregon']);
});

test('render writes every section and escapes table pipes', () => {
  const out = render({ site: 'sc-domain:grassfed.food', throughDate: '2026-12-19', dateRows: DATES, queryRows: QUERIES, pageRows: PAGES, generated: '2026-12-22' });
  for (const h of ['## Last 28 days', '## Last 7 days', '## By day, last 14 days', '## By month', '## Top pages, last 28 days', '## Top searches, last 28 days', '## Near misses, last 28 days']) assert.ok(out.includes(h), h);
  assert.match(out, /\| Clicks \| 84 \| 28 \| \+200% \|/);
  assert.match(out, /\| 2026-12 \(through Dec 19\) \| 57 \| 380 \|/);
  assert.match(out, /\| \/states\/texas\/ \| 7 \| 200 \| 3\.5% \| 9\.0 \|/);
  assert.match(out, /raw milk \\\| oregon/);
  assert.match(out, /\| bulk beef texas \| 6 \|[^\n]*\n\| grass fed beef near me \| 4 \|/); // most clicks first
  assert.doesNotMatch(out, /\u2014/);
});

test('render copes with no data yet', () => {
  const out = render({ site: 'sc-domain:grassfed.food', throughDate: '2026-12-19', dateRows: [], queryRows: [], pageRows: [], generated: '2026-12-22' });
  assert.match(out, /\| Clicks \| 0 \| 0 \| no change \|/);
  assert.match(out, /_None yet\._/);
});

test('pathOf trims the host', () => {
  assert.equal(pathOf('https://grassfed.food/guides/what-is-grass-fed/'), '/guides/what-is-grass-fed/');
});

test('checkSite accepts both property kinds and explains a bad one', () => {
  assert.equal(checkSite('sc-domain:grassfed.food'), 'sc-domain:grassfed.food');
  assert.equal(checkSite('https://grassfed.food/'), 'https://grassfed.food/');
  assert.throws(() => checkSite('https://grassfed.food'), /final slash/);
  assert.throws(() => checkSite('grassfed.food'), /sc-domain/);
});

test('pull signs with the Search Console scope and asks for the right ranges', async () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const key = { client_email: 'reader@example.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
  const requests = [];
  const fakeFetch = async (url, opts) => {
    if (url === 'https://oauth2.googleapis.com/token') {
      const [h, p, sig] = new URLSearchParams(opts.body.toString()).get('assertion').split('.');
      assert.ok(crypto.verify('RSA-SHA256', Buffer.from(`${h}.${p}`), publicKey, Buffer.from(sig, 'base64url')));
      assert.equal(JSON.parse(Buffer.from(p, 'base64url')).scope, 'https://www.googleapis.com/auth/webmasters.readonly');
      return new Response(JSON.stringify({ access_token: 't0k' }));
    }
    assert.equal(url, 'https://searchconsole.googleapis.com/webmasters/v3/sites/sc-domain%3Agrassfed.food/searchAnalytics/query');
    const body = JSON.parse(opts.body);
    requests.push(body);
    return new Response(JSON.stringify({ rows: body.dimensions[0] === 'date' ? DATES : body.dimensions[0] === 'query' ? QUERIES : PAGES }));
  };
  const data = await pull({ key, site: 'sc-domain:grassfed.food', today: new Date('2026-12-22T15:00:00Z'), fetchImpl: fakeFetch });
  assert.equal(data.throughDate, '2026-12-19');
  const date = requests.find((q) => q.dimensions[0] === 'date');
  assert.deepEqual([date.startDate, date.endDate, date.type], ['2025-09-01', '2026-12-19', 'web']);
  const qr = requests.find((q) => q.dimensions[0] === 'query');
  assert.deepEqual([qr.startDate, qr.endDate], ['2026-11-22', '2026-12-19']);
  assert.equal(data.queryRows.length, 4);
  const pd = requests.find((q) => q.dimensions.length === 2);
  assert.deepEqual([pd.dimensions, pd.startDate, pd.rowLimit, pd.startRow], [['date', 'page'], '2025-09-01', 25000, 0]);
});

test('pull explains a permission error', async () => {
  const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const key = { client_email: 'r@x', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
  const fakeFetch = async (url) => (url.includes('token')
    ? new Response(JSON.stringify({ access_token: 't' }))
    : new Response(JSON.stringify({ error: { message: 'User does not have sufficient permission for site' } }), { status: 403 }));
  await assert.rejects(pull({ key, site: 'sc-domain:grassfed.food', fetchImpl: fakeFetch }), /added as a user on this Search Console property/);
});

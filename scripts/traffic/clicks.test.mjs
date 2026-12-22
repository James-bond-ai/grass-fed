// Run with: node --test scripts/traffic/clicks.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { normalizeUrl, buildMatcher, countClicks, describe, render, addDays } from './clicks.mjs';
import { pull } from './farm-clicks.mjs';
import { loadAllFarms } from '../../src/data/farms.mjs';

const FARMS = [
  { slug: 'oak-hill', farm_name: 'Oak Hill Farm', state: 'VA', website: 'https://www.oakhill.com/', ordering_url: 'https://oakhill.com/shop/', listing_status: 'published' },
  { slug: 'red-barn', farm_name: 'Red Barn | Beef', state: 'TX', website: 'https://app.barn2door.com/e/red-barn', ordering_url: '', listing_status: 'published' },
  { slug: 'blue-sky', farm_name: 'Blue Sky Ranch', state: 'MT', website: 'https://app.barn2door.com/e/blue-sky/', ordering_url: '', listing_status: 'published' },
  { slug: 'gone', farm_name: 'Gone Farm', state: 'OH', website: 'http://gonefarm.net', listing_status: 'rejected' },
];
const row = (date, url, n) => ({ dimensionValues: [{ value: date }, { value: url }], metricValues: [{ value: String(n) }] });

test('normalizeUrl drops www, trailing slash, query and fragment', () => {
  assert.deepEqual(normalizeUrl('https://WWW.OakHill.com/Shop/?utm=x#top'), { host: 'oakhill.com', path: '/shop' });
  assert.deepEqual(normalizeUrl('oakhill.com'), { host: 'oakhill.com', path: '' });
  assert.equal(normalizeUrl('mailto:a@b.com'), null);
  assert.equal(normalizeUrl('(not set)'), null);
});

test('buildMatcher tells apart farms on a shared store host and follows deeper pages', () => {
  const match = buildMatcher(FARMS);
  assert.equal(match('https://oakhill.com/'), 'oak-hill');
  assert.equal(match('https://oakhill.com/shop/beef/ribeye?ref=gf'), 'oak-hill');
  assert.equal(match('https://www.oakhill.com/about'), 'oak-hill');
  assert.equal(match('https://app.barn2door.com/e/red-barn/products/123'), 'red-barn');
  assert.equal(match('https://app.barn2door.com/e/blue-sky'), 'blue-sky');
  assert.equal(match('https://app.barn2door.com/e/blue-skyline'), null);
  assert.equal(match('https://app.barn2door.com/'), null);
  assert.equal(match('https://gonefarm.net/x'), 'gone');
  assert.equal(match('https://policies.google.com/'), null);
});

test('countClicks splits the windows and ranks farms', () => {
  const rows = [
    row('20261221', 'https://oakhill.com/shop/', 3), // last 7 days
    row('20261215', 'https://www.oakhill.com/', 2), // inside 7 days (Dec 15 to 21)
    row('20261201', 'https://app.barn2door.com/e/red-barn', 4), // inside 28 days only
    row('20261020', 'https://app.barn2door.com/e/red-barn', 5), // all time only
    row('20261210', 'https://policies.google.com/', 7), // not a farm
    row('20261222', 'https://oakhill.com/', 9), // after throughDate, ignored
  ];
  const c = countClicks(rows, buildMatcher(FARMS), '2026-12-21');
  assert.equal(c.week, '2026-12-15');
  assert.equal(c.month, addDays('2026-12-21', -27));
  assert.deepEqual(c.ranked.map((r) => [r.slug, r.week, r.month, r.all]), [['red-barn', 0, 4, 9], ['oak-hill', 5, 5, 5]]);
  assert.deepEqual(c.totals, { week: 5, month: 9, all: 14 });
  assert.deepEqual(c.other, { week: 0, month: 7, all: 7 });
  assert.equal(c.otherHosts.get('policies.google.com'), 7);
  assert.equal(c.first, '2026-10-20');
  assert.deepEqual([...c.months], [['2026-12', 9], ['2026-10', 5]]);
  const out = render({ ...c, ranked: describe(c.ranked, FARMS) }, '2026-12-21');
  assert.match(out, /\| December 2026 \(through Dec 21\) \| 9 \|\n\| October 2026 \| 5 \|/);
  assert.match(out, /## Other outside sites[\s\S]*\| policies\.google\.com \| 7 \|/);
});

test('render writes the totals, the top farms and the full list', () => {
  const many = Array.from({ length: 12 }, (_, i) => ({ slug: `f${i}`, farm_name: `Farm ${i}`, state: 'CA', listing_status: i === 11 ? 'held' : 'published' }));
  const rows = many.map((f, i) => ({ slug: f.slug, week: 1, month: 2, all: 20 - i }));
  const out = render({ ranked: describe(rows, many), totals: { week: 12, month: 24, all: 174 }, other: { week: 1, month: 1, all: 3 }, first: '2026-10-02', week: '2026-12-15', month: '2026-11-24' }, '2026-12-21');
  assert.match(out, /Last 7 days: Dec 15, 2026 to Dec 21, 2026\. Last 28 days: Nov 24, 2026 to Dec 21, 2026\. All time: from the first recorded click on Oct 2, 2026\./);
  assert.match(out, /\| Clicks to farm sites \| 12 \| 24 \| 174 \|/);
  assert.match(out, /## Top 10 farms[\s\S]*\| 1 \| \[Farm 0\]\(https:\/\/grassfed\.food\/farm\/f0\/\) \| CA \| 1 \| 2 \| 20 \|/);
  const top = out.split('## All farms with clicks')[0];
  assert.doesNotMatch(top, /Farm 10/);
  assert.match(out, /\| 12 \| Farm 11 \(no longer listed\) \| CA \| 1 \| 2 \| 9 \|\n$/);
  assert.doesNotMatch(out, /\u2014/);
});

test('render says so when there are no farm clicks yet, and escapes names', () => {
  assert.match(render({ ranked: [], totals: {}, other: { all: 0 } }, '2026-12-21'), /No clicks to farm websites recorded through Dec 21, 2026\.\n$/);
  const out = render({ ranked: describe([{ slug: 'red-barn', week: 1, month: 1, all: 1 }], FARMS), totals: { week: 1, month: 1, all: 1 }, other: { week: 0, month: 0, all: 0 }, first: '2026-12-21', week: '2026-12-15', month: '2026-11-24' }, '2026-12-21');
  assert.match(out, /\[Red Barn \\\| Beef\]/);
  assert.doesNotMatch(out, /## All farms with clicks/);
});

test('every real listing matches its own website and ordering page', () => {
  const farms = loadAllFarms();
  const match = buildMatcher(farms);
  for (const f of farms) {
    for (const link of [f.website, f.ordering_url].filter(Boolean)) {
      if (!normalizeUrl(link)) continue;
      assert.equal(match(link), f.slug, `${link} should match ${f.slug}`);
    }
  }
});

test('pull asks for outbound clicks by date and address', async () => {
  const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const key = { client_email: 'r@x', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
  const requests = [];
  const fakeFetch = async (url, opts) => {
    if (url.includes('token')) return new Response(JSON.stringify({ access_token: 't' }));
    requests.push(JSON.parse(opts.body));
    return new Response(JSON.stringify({ rows: [] }));
  };
  const out = await pull({ key, property: '1', today: new Date('2026-12-27T14:00:00Z'), fetchImpl: fakeFetch });
  assert.equal(out.throughDate, '2026-12-26');
  const clicks = requests.find((r) => r.dimensions.length === 2);
  assert.deepEqual(clicks.dimensions.map((d) => d.name), ['date', 'linkUrl']);
  assert.equal(clicks.dimensionFilter.filter.stringFilter.value, 'click');
  assert.deepEqual(clicks.dateRanges, [{ startDate: '2025-01-01', endDate: '2026-12-26' }]);
});

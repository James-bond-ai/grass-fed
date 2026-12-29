// Run with: node --test scripts/traffic/ga4.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { summarize, mergeTable, monthKeyOf, monthLabel, daily, recentSection, mergeRecent, RECENT_START } from './table.mjs';
import { pull } from './ga4.mjs';

const row = (dims, mets) => ({ dimensionValues: dims.map((value) => ({ value })), metricValues: mets.map((value) => ({ value: String(value) })) });
const TOTALS = [row(['202611'], [1200, 3400]), row(['202612'], [800, 2000])];
const COUNTRY = [
  row(['202611', 'US'], [900]), row(['202611', 'GB'], [60]), row(['202611', 'IN'], [240]),
  row(['202612', 'US'], [500]), row(['202612', 'CA'], [100]), row(['202612', 'DE'], [200]),
];
const DOC = `# Traffic watch

| Month | Sessions | Pageviews | Share from US/UK/CA/AU/NZ | Entered by |
|---|---|---|---|---|

## After
text
`;

test('summarize adds up sessions from target countries', () => {
  const s = summarize(TOTALS, COUNTRY);
  assert.deepEqual(s.map((m) => [m.month, m.sessions, m.pageviews, m.target]), [['2026-11', 1200, 3400, 960], ['2026-12', 800, 2000, 600]]);
});

test('monthKeyOf reads several month spellings', () => {
  assert.equal(monthKeyOf('2026-12 (through Dec 21)'), '2026-12');
  assert.equal(monthKeyOf('November 2026'), '2026-11');
  assert.equal(monthKeyOf('Oct 2026'), '2026-10');
  assert.equal(monthKeyOf('n/a'), null);
});

test('monthLabel marks only a partial month', () => {
  assert.equal(monthLabel('2026-12', '2026-12-21'), '2026-12 (through Dec 21)');
  assert.equal(monthLabel('2026-11', '2026-11-30'), '2026-11');
  assert.equal(monthLabel('2026-11', '2026-12-21'), '2026-11');
});

test('mergeTable fills an empty table and keeps text after it', () => {
  const out = mergeTable(DOC, summarize(TOTALS, COUNTRY), '2026-12-21');
  assert.match(out, /\| 2026-11 \| 1,200 \| 3,400 \| 80% \| GA4 job \|\n\| 2026-12 \(through Dec 21\) \| 800 \| 2,000 \| 75% \| GA4 job \|\n\n## After\ntext\n$/);
});

test('mergeTable replaces its own rows and leaves hand-entered rows alone', () => {
  const first = mergeTable(DOC, summarize(TOTALS, COUNTRY), '2026-12-14');
  const withHand = first.replace('| 2026-11 | 1,200 | 3,400 | 80% | GA4 job |', '| November 2026 | 1,150 | 3,300 | 79% | Harry |');
  const again = mergeTable(withHand, summarize(TOTALS, COUNTRY), '2026-12-21');
  assert.match(again, /\| November 2026 \| 1,150 \| 3,300 \| 79% \| Harry \|/);
  assert.doesNotMatch(again, /\| 2026-11 \|/);
  assert.equal((again.match(/2026-12 \(through/g) || []).length, 1);
  assert.match(again, /2026-12 \(through Dec 21\)/);
  assert.equal(mergeTable(again, summarize(TOTALS, COUNTRY), '2026-12-21'), again);
});

test('mergeTable refuses a file without the table', () => {
  assert.throws(() => mergeTable('# nothing here\n', [], '2026-12-21'), /Could not find/);
});

test('recentSection compares two weeks and lists days and channels', () => {
  const days = daily(
    [row(['20261221'], [10, 15]), row(['20261215'], [5, 6]), row(['20261214'], [4, 8])],
    [row(['20261221', 'US'], [6]), row(['20261221', 'DE'], [4])],
    [row(['20261221', 'Organic Search'], [7]), row(['20261221', 'Direct'], [3]), row(['20261214', 'Direct'], [4])],
    [row(['20261221', 'google'], [5]), row(['20261221', 'bing'], [2]), row(['20261214', 'bing'], [1])],
  );
  const out = recentSection(days, '2026-12-21');
  assert.match(out, /\| Measure \| Dec 15 to Dec 21 \| Dec 8 to Dec 14 \| Change \|/);
  assert.match(out, /\| Sessions \| 15 \| 4 \| \+275% \|/);
  assert.match(out, /\| Sessions from search engines \(unpaid\) \| 7 \| 0 \| new \|/);
  assert.match(out, /\| Dec 21 \| 10 \| 15 \| 7 \| 6 \|/);
  assert.match(out, /\| Direct \| 3 \| 4 \| 7 \|/);
  assert.match(out, /\| Search engine \|[\s\S]*\| google \| 5 \| 0 \| 5 \|\n\| bing \| 2 \| 1 \| 3 \|/);
  assert.equal((out.match(/^\| Dec \d+ \|/gm) || []).length, 14);
  assert.doesNotMatch(out, /\u2014/);
});

test('mergeRecent adds the section once and then replaces it', () => {
  const one = mergeRecent(DOC, recentSection(new Map(), '2026-12-20'));
  const two = mergeRecent(one, recentSection(new Map(), '2026-12-21'));
  assert.equal(two.split(RECENT_START).length, 2);
  assert.match(two, /through Dec 21/);
  assert.doesNotMatch(two, /through Dec 20/);
  assert.ok(two.startsWith(DOC.trimEnd()));
  // The monthly table still merges with the section below it.
  assert.match(mergeTable(two, summarize(TOTALS, COUNTRY), '2026-12-21'), /GA4 job \|\n\n## After/);
});

test('pull signs a valid assertion and asks for the right reports', async () => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const key = { client_email: 'reader@example.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
  const requests = [];
  const fakeFetch = async (url, opts) => {
    if (url === 'https://oauth2.googleapis.com/token') {
      const assertion = new URLSearchParams(opts.body.toString()).get('assertion');
      const [h, p, sig] = assertion.split('.');
      assert.ok(crypto.verify('RSA-SHA256', Buffer.from(`${h}.${p}`), publicKey, Buffer.from(sig, 'base64url')));
      const claims = JSON.parse(Buffer.from(p, 'base64url'));
      assert.equal(claims.scope, 'https://www.googleapis.com/auth/analytics.readonly');
      assert.equal(claims.iss, key.client_email);
      return new Response(JSON.stringify({ access_token: 't0k' }));
    }
    assert.equal(opts.headers.Authorization, 'Bearer t0k');
    assert.match(url, /properties\/123456789:runReport$/);
    const body = JSON.parse(opts.body);
    requests.push(body);
    if (body.dimensions[0].name === 'date') return new Response(JSON.stringify({ rows: [] }));
    return new Response(JSON.stringify({ rows: body.dimensions.length === 1 ? TOTALS : COUNTRY }));
  };
  const { summaries, throughDate } = await pull({ key, property: '123456789', today: new Date('2026-12-22T15:00:00Z'), fetchImpl: fakeFetch });
  assert.equal(throughDate, '2026-12-21');
  assert.deepEqual(requests[0].dateRanges, [{ startDate: '2025-12-01', endDate: '2026-12-21' }]);
  assert.equal(summaries.length, 2);
  const byDay = requests.filter((q) => q.dimensions[0].name === 'date');
  assert.deepEqual(byDay.map((q) => q.dimensions[1]?.name ?? null), [null, 'countryId', 'sessionDefaultChannelGroup', 'sessionSource']);
  assert.equal(byDay[3].dimensionFilter.filter.stringFilter.value, 'Organic Search');
  assert.deepEqual(byDay[0].dateRanges, [{ startDate: '2026-11-24', endDate: '2026-12-21' }]);
});

test('pull explains a permission error', async () => {
  const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const key = { client_email: 'r@x', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
  const fakeFetch = async (url) => (url.includes('token')
    ? new Response(JSON.stringify({ access_token: 't' }))
    : new Response(JSON.stringify({ error: { message: 'User does not have sufficient permissions' } }), { status: 403 }));
  await assert.rejects(pull({ key, property: '1', fetchImpl: fakeFetch }), /Viewer on this GA4 property/);
});

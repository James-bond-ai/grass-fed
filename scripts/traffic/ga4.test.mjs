// Run with: node --test scripts/traffic/ga4.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { summarize, mergeTable, monthKeyOf, monthLabel } from './table.mjs';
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
    return new Response(JSON.stringify({ rows: body.dimensions.length === 1 ? TOTALS : COUNTRY }));
  };
  const { summaries, throughDate } = await pull({ key, property: '123456789', today: new Date('2026-12-22T15:00:00Z'), fetchImpl: fakeFetch });
  assert.equal(throughDate, '2026-12-21');
  assert.deepEqual(requests[0].dateRanges, [{ startDate: '2025-12-01', endDate: '2026-12-21' }]);
  assert.equal(summaries.length, 2);
});

test('pull explains a permission error', async () => {
  const { privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const key = { client_email: 'r@x', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
  const fakeFetch = async (url) => (url.includes('token')
    ? new Response(JSON.stringify({ access_token: 't' }))
    : new Response(JSON.stringify({ error: { message: 'User does not have sufficient permissions' } }), { status: 403 }));
  await assert.rejects(pull({ key, property: '1', fetchImpl: fakeFetch }), /Viewer on this GA4 property/);
});

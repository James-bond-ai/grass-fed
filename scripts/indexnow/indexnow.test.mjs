// Run with: node --test scripts/indexnow/indexnow.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { KEY, KEY_URL, ENDPOINT, fingerprint, recordPages, changedPages, nextRecord, sendNotice, keyFileLive } from './indexnow.mjs';

const page = (main, { title = 'T', head = '', footer = 'f' } = {}) => `<html><head><title>${title}</title><meta name="description" content="d">${head}</head><body><nav>menu</nav><main>${main}</main><footer>${footer}</footer></body></html>`;

test('the key file on the site holds the key and fits the rules', () => {
  assert.match(KEY, /^[a-f0-9]{32}$/);
  assert.equal(fs.readFileSync(new URL(`../../public/${KEY}.txt`, import.meta.url), 'utf8').trim(), KEY);
});

test('a page counts as changed only when its words change', () => {
  const a = fingerprint(page('<p class="a">Beef $9</p>'));
  assert.equal(fingerprint(page('<p class="b">Beef   $9</p><script>x()</script>', { head: '<link href="/new.css">', footer: 'other' })), a);
  assert.notEqual(fingerprint(page('<p>Beef $10</p>')), a);
  assert.notEqual(fingerprint(page('<p>Beef $9</p>', { title: 'New' })), a);
});

test('the record covers the pages in the sitemap and nothing else', () => {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'indexnow-'));
  for (const p of ['', 'a', 'hidden']) {
    fs.mkdirSync(path.join(dist, p), { recursive: true });
    fs.writeFileSync(path.join(dist, p, 'index.html'), page(p));
  }
  fs.writeFileSync(path.join(dist, 'sitemap-index.xml'), '<loc>https://grassfed.food/sitemap-0.xml</loc>');
  fs.writeFileSync(path.join(dist, 'sitemap-0.xml'), '<url><loc>https://grassfed.food/</loc></url><url><loc>https://grassfed.food/a/</loc></url>');
  assert.deepEqual(Object.keys(recordPages(dist)), ['/', '/a/']);
});

test('new, changed and removed pages are found', () => {
  assert.deepEqual(changedPages({ '/a/': '1', '/b/': '2', '/c/': '3' }, { '/a/': '1', '/b/': '0', '/d/': '4' }), { added: ['/c/'], changed: ['/b/'], gone: ['/d/'] });
});

test('without a record only the raw milk pages go out', () => {
  assert.deepEqual(changedPages({ '/': '1', '/raw-milk/ohio/': '2', '/guides/raw-milk-laws-by-state/': '3' }, null), { added: ['/raw-milk/ohio/'], changed: [], gone: [] });
});

test('the notice holds the site, the key and full addresses only', async () => {
  let sent;
  const answer = await sendNotice(['/raw-milk/ohio/'], async (url, opts) => {
    sent = { url, body: JSON.parse(opts.body) };
    return new Response('', { status: 202 });
  });
  assert.equal(sent.url, ENDPOINT);
  assert.deepEqual(sent.body, { host: 'grassfed.food', key: KEY, keyLocation: KEY_URL, urlList: ['https://grassfed.food/raw-milk/ohio/'] });
  assert.equal(answer.status, 202);
});

test('nothing is sent before the key file is live', async () => {
  assert.equal(await keyFileLive(async () => new Response('no', { status: 404 }), 2, 0), false);
  let n = 0;
  assert.equal(await keyFileLive(async () => (n++ ? new Response(`${KEY}\n`) : new Response('', { status: 404 })), 3, 0), true);
});

test('pages sent before the key was checked go out once more, not twice', () => {
  const now = { '/a/': '1', '/b/': '2' };
  const first = nextRecord(now, { '/b/': '2', '/old/': '3' }, ['/a/', '/old/'], false);
  assert.deepEqual(first, { '/a/': '1?', '/b/': '2', '/old/': 'gone?' });
  const again = changedPages(now, first);
  assert.deepEqual(again, { added: [], changed: ['/a/'], gone: ['/old/'] });
  assert.deepEqual(nextRecord(now, first, ['/a/', '/old/'], false), now);
  assert.deepEqual(nextRecord(now, first, ['/a/', '/old/'], true), now);
});

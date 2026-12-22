// Run with: node --test scripts/audit/seo.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { auditPage, expectedTypes } from './seo.mjs';

const page = ({ title = 'Grass-fed farms in Texas | grassfed.food', desc = 'x'.repeat(120), canonical = 'https://grassfed.food/farms/texas/', robots = '', ld = '', h1 = '<h1>Texas</h1>' } = {}) => `<html><head><title>${title}</title>
<meta name="description" content="${desc}" />${canonical ? `<link rel="canonical" href="${canonical}" />` : ''}${robots ? `<meta name="robots" content="${robots}" />` : ''}${ld}</head><body>${h1}<a href="/farm/a/">A</a><a href="https://example.com/">x</a></body></html>`;

test('a clean page has no errors or warnings', () => {
  const r = auditPage('/farms/texas/', page());
  assert.deepEqual([r.errors, r.warnings], [[], []]);
  assert.deepEqual(r.links, ['/farm/a/', 'https://example.com/']);
});

test('missing basics are errors, length and h1 problems are warnings', () => {
  const r = auditPage('/farms/texas/', page({ title: '', desc: '', canonical: '' }));
  assert.deepEqual(r.errors, ['no <title>', 'no meta description', 'no canonical link']);
  const w = auditPage('/farms/texas/', page({ title: 'y'.repeat(70), h1: '' })).warnings;
  assert.ok(w.some((m) => m.startsWith('title is 70')));
  assert.ok(w.some((m) => m.startsWith('0 h1')));
});

test('structured data types are collected and bad JSON is an error', () => {
  const ld = '<script type="application/ld+json">[{"@type":"BreadcrumbList"},{"@type":"ItemList"}]</script><script type="application/ld+json">{oops</script>';
  const r = auditPage('/farms/texas/', page({ ld }));
  assert.deepEqual(r.types, ['BreadcrumbList', 'ItemList']);
  assert.deepEqual(r.errors, ['structured data is not valid JSON']);
});

test('noindex is read from the robots tag', () => {
  assert.equal(auditPage('/shortlist/', page({ robots: 'noindex, follow' })).noindex, true);
});

test('expectedTypes by kind of page', () => {
  assert.deepEqual(expectedTypes('/farm/2a-beef/'), ['LocalBusiness or Organization', 'BreadcrumbList']);
  assert.deepEqual(expectedTypes('/dairy/vermont/'), ['ItemList', 'BreadcrumbList']);
  assert.deepEqual(expectedTypes('/guides/is-grass-fed-beef-worth-it/'), ['Article', 'BreadcrumbList']);
  assert.deepEqual(expectedTypes('/about/'), []);
});

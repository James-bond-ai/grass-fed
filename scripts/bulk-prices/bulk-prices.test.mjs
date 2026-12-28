// Run with: node --test scripts/bulk-prices/bulk-prices.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkBulkPrices } from './check.mjs';
import { loadBulkPrices, priceText, priceDetail, totalRange, pricedFarms } from '../../src/data/bulk-prices.mjs';
import { loadAllFarms } from '../../src/data/farms.mjs';

const today = new Date().toISOString().slice(0, 10);

test('the price file is valid', () => {
  assert.deepEqual(checkBulkPrices(loadBulkPrices(), loadAllFarms(), today).errors, []);
});

test('a deposit entered as a price, a missing source and an unknown farm are errors', () => {
  const slug = Object.keys(loadBulkPrices())[0];
  const bad = { [slug]: { checked_on: today, finish: 'grass-finished', shares: { half: { price: 75, basis: 'flat', source_url: 'https://a.com/x' }, whole: { price: 5000, basis: 'flat' } } }, nope: {} };
  const { errors } = checkBulkPrices(bad, loadAllFarms(), today);
  assert.equal(errors.length, 3);
  assert.match(errors.join('\n'), /deposit/);
});

test('prices read the way the farm gives them', () => {
  assert.equal(priceText({ price: 1599, basis: 'flat' }), '$1,599');
  assert.equal(priceText({ price: 7.75, price_high: 8, basis: 'hanging' }), '$7.75 to $8.00/lb hanging');
  assert.equal(priceDetail({ price: 2750, basis: 'flat', lbs: 225 }), 'about 225 lb, works out to $12.22/lb');
  assert.equal(priceDetail({ price: 8, basis: 'hanging', total: [2400, 2800] }), 'about $2,400 to $2,800 in all');
});

test('the range skips closed farms, dated lists and per-pound prices with no total', () => {
  const r = (half, more = {}) => ({ prices: { shares: { half }, ...more } });
  const rows = [r({ price: 2500, basis: 'flat' }), r({ price: 9, basis: 'hanging', total: [2750, 2900] }), r({ price: 7, basis: 'hanging' }), r({ price: 900, basis: 'flat' }, { closed: 'Sold out' }), r({ price: 9000, basis: 'flat' }, { dated: '2022' })];
  assert.deepEqual(totalRange(rows, 'half'), { farms: 2, low: 2500, high: 2900 });
});

test('stale prices drop off, and too few prices means no table', () => {
  const farms = Array.from({ length: 6 }, (_, i) => ({ slug: `f${i}`, farm_name: `F${i}` }));
  const entry = (d) => ({ checked_on: d, shares: { half: { price: 2500, basis: 'flat' } } });
  const all = Object.fromEntries(farms.map((f) => [f.slug, entry(today)]));
  assert.equal(pricedFarms('florida', farms, all).rows.length, 6);
  assert.equal(pricedFarms('ohio', farms, all), null);
  all.f0 = entry('2026-01-01');
  all.f1 = entry('2026-01-01');
  assert.equal(pricedFarms('florida', farms, all), null);
});

// Run with: node --test scripts/prices/prices.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRobots, robotsAllow, fromWoo, readShop, client } from './shop-feeds.mjs';
import { pounds, farmPrices } from './classify.mjs';
import { hasPrice, postedInShop, postedOnPage, mergeMonth } from './collect.mjs';
import { observations, average, change, priceReport, loadPrices, keyOf } from '../../src/data/prices.mjs';
import { checkPrices } from './check.mjs';
import { loadPublishedFarms, loadAllFarms } from '../../src/data/farms.mjs';

const item = (title, option, price, more = {}) => ({ title, option, price, available: true, grams: null, text: '', url: 'https://f.com/products/x', ...more });
const farm = (category = 'grass-finished', species = ['beef', 'pork', 'poultry', 'eggs', 'lamb']) => ({ slug: 'f', species, feeding_claim: { category } });
const price = (i, f = farm()) => Object.fromEntries(Object.entries(farmPrices(f, [].concat(i))).map(([k, v]) => [k, v.price]));

test('robots.txt is followed', () => {
  const r = parseRobots('User-agent: *\nDisallow: /*?format=json\nDisallow: /cart\nAllow: /cart/ok\n\nUser-agent: Other\nDisallow: /');
  assert.equal(robotsAllow(r, '/products.json?limit=250'), true);
  assert.equal(robotsAllow(r, '/shop?format=json'), false);
  assert.equal(robotsAllow(r, '/cart/x'), false);
  assert.equal(robotsAllow(r, '/cart/ok'), true);
  assert.equal(robotsAllow(parseRobots('User-agent: *\nDisallow: /'), '/products.json'), false);
});

test('a shop that disallows its product list is not read', async () => {
  const asked = [];
  const get = client(async (url) => { asked.push(url); return { ok: url.endsWith('robots.txt'), status: 200, url, headers: new Headers(), text: async () => 'User-agent: *\nDisallow: /' }; }, 0);
  assert.equal((await readShop({ website: 'https://f.com/' }, get)).system, null);
  assert.deepEqual(asked, ['https://f.com/robots.txt']);
});

test('a shop that answers in another currency is skipped', async () => {
  const shop = (cookie) => client(async (url) => ({ ok: !url.endsWith('robots.txt'), status: 200, url, headers: new Headers({ 'set-cookie': cookie }), text: async () => JSON.stringify({ products: [{ title: 'Eggs', handle: 'eggs', variants: [{ title: '1 Dozen', price: '8.00' }] }] }) }), 0);
  assert.equal((await readShop({ website: 'https://f.com/' }, shop('cart_currency=USD; path=/'))).items.length, 1);
  assert.equal((await readShop({ website: 'https://f.com/' }, shop('cart_currency=CAD; path=/'))).why, 'prices shown in CAD');
});

test('weights', () => {
  const cases = { '1.25 - 1.5 lbs': 1.375, '12 oz': 0.75, '80/20 - 16oz Package': 1, '.51 lbs': 0.51, '1 1/2 lb': 1.5, '10#': 10, '3 lb 4 oz': null, 'Large': null };
  for (const [t, w] of Object.entries(cases)) assert.equal(pounds(t), w, t);
});

test('prices become dollars a pound, a dozen or nothing', () => {
  assert.deepEqual(price(item('Ground Beef', '1 lb', 12)), { 'ground-beef': 12 });
  assert.deepEqual(price(item('Ground Beef (1 lb. packs) $10.95/lb', '', 10.95)), { 'ground-beef': 10.95 });
  assert.deepEqual(price(item('Ribeye Steak', '12 oz', 27)), { ribeye: 36 });
  assert.deepEqual(price(item('Farm Fresh Eggs', '1 Dozen', 7)), { eggs: 7 });
  assert.deepEqual(price([item('Chuck Roast', '2-3 lbs', 30), item('Chuck Roast', '3-4 lbs', 49)]), { 'chuck-roast': 13 });
});

test('unclear or unlike items are left out', () => {
  for (const i of [
    item('Ground Beef', '', 12), item('Ground Beef', '25 lb', 200), item('Ground Beef Box', '1 lb', 90), item('Primal Ground Beef Organ Blend', '1 lb', 15),
    item('Ribeye Steak', '2 Steaks, Each 10 oz', 81), item('Ribeye Steak', 'Small (up to 1 lb)', 35), item('Ground Beef', '3-pack 1 lb', 33),
    item('Ground Bison', '1 lb', 16), item('Half Beef Deposit', '', 400), item('Duck Eggs', '1 Dozen', 13), item('Ground Beef', '1 lb', 0),
    item('Ground Beef Fat', '1 lb', 5), item('Salmon fillet', '6 oz', 13), item('Ground Beef', '1 lb', 11, { text: 'Raised by our neighbors.' }),
  ]) assert.deepEqual(price(i), {}, `${i.title} ${i.option}`);
});

test('only beef sold as grass-fed counts', () => {
  const gb = item('Ground Beef', '1 lb', 12);
  assert.deepEqual(price(gb, farm('grain-finished')), {});
  assert.deepEqual(price(gb, farm('both')), {});
  assert.deepEqual(price(item('Grass Finished Ground Beef', '1 lb', 12), farm('both')), { 'ground-beef': 12 });
  assert.deepEqual(price(item('Ground Beef', '1 lb', 12, { text: 'Our corn finished beef.' })), {});
  assert.deepEqual(price(item('Ground Beef', '1 lb', 12, { text: 'Never any corn or grain. Not grain finished.' })), { 'ground-beef': 12 });
  assert.deepEqual(price(item('Whole Chicken', '4 lb', 28), farm('grass-finished', ['beef'])), {});
});

test('a WooCommerce price is read in dollars', () => {
  const [i] = fromWoo([{ name: 'Eggs', prices: { price: '750', currency_code: 'USD', currency_minor_unit: 2 } }], 'https://f.com');
  assert.equal(i.price, 7.5);
});

test('a hand-read price is found again only when it still says the same', () => {
  assert.equal(hasPrice('Half: $3,099.00 total', '3099'), true);
  assert.equal(hasPrice('$30,990', '3099'), false);
  assert.equal(hasPrice('$12.50 a lb', '$12'), false);
  const e = { find: ['3099'], url: 'https://f.com/products/half' };
  assert.equal(postedInShop(e, [item('Half', '', 3099, { url: 'https://www.f.com/products/half' })]), true);
  assert.equal(postedInShop(e, [item('Half', '', 3200, { url: 'https://f.com/products/half' })]), false);
  assert.equal(postedInShop(e, [item('Other', '', 3099)]), null);
  assert.equal(postedOnPage(e, '<p>Half <b>$3,099</b></p>'), true);
  assert.equal(postedOnPage(e, '<p>Half $3,199</p><img src="/3099.jpg">'), false);
});

const obs = (n, p = (i) => 10 + i, product = 'ground-beef') => Array.from({ length: n }, (_, i) => ({ slug: `f${i}`, product, price: p(i), lbs: null }));

test('an average needs enough farms', () => {
  assert.equal(average(obs(7), 'ground-beef'), null);
  const a = average(obs(9), 'ground-beef');
  assert.deepEqual([a.farms, a.average, a.low, a.high, a.perLb], [9, 14, 12, 16, null]);
});

test('a hand-read price counts only for a month it was read or found again', () => {
  const posted = [{ slug: 'a', product: 'half-cow', price: [2000, 3000], lbs: [200], read_on: '2027-01-04' }, { slug: 'b', product: 'half-cow', price: [2600], read_on: '2027-01-04' }];
  assert.equal(observations({ month: '2027-01', shops: {} }, posted).length, 2);
  assert.deepEqual(observations({ month: '2027-02', shops: {}, confirmed: ['a/half-cow'] }, posted).map((o) => [o.slug, o.price, o.lbs]), [['a', 2500, 200]]);
});

test('a second run in a month keeps what the first one read', () => {
  const old = { month: '2027-01', read_from: '2027-01-01', read_to: '2027-01-01', shops: { a: { eggs: 7 }, b: { eggs: 8 } }, confirmed: ['x/half-cow'], reread: ['y/half-cow'] };
  const now = { month: '2027-01', read_from: '2027-01-02', read_to: '2027-01-02', shops: { b: { eggs: 9 } }, confirmed: ['y/half-cow'], reread: ['x/half-cow', 'z/half-cow'] };
  assert.deepEqual(mergeMonth(old, now), { month: '2027-01', read_from: '2027-01-01', read_to: '2027-01-02', shops: { a: { eggs: 7 }, b: { eggs: 9 } }, confirmed: ['x/half-cow', 'y/half-cow'], reread: ['z/half-cow'] });
});

test('the change since last month compares the same farms', () => {
  const now = [...obs(8, () => 11), { slug: 'new', product: 'ground-beef', price: 30 }];
  assert.equal(Math.round(change(now, obs(8, () => 10), 'ground-beef').percent), 10);
  assert.equal(change(now, obs(7, () => 10), 'ground-beef'), null);
});

test('the saved price files are valid and make a page', () => {
  assert.deepEqual(checkPrices(loadPrices(), loadAllFarms(), '2100-01-01').errors, []);
  const r = priceReport(loadPublishedFarms());
  assert.ok(r.products['half-cow'].farms >= 8 && r.products['ground-beef'].farms >= 8);
  assert.ok(r.from.startsWith(r.month) && r.to.startsWith(r.month));
});

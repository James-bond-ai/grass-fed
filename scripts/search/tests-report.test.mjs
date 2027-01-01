// Run with: node --test scripts/search/tests-report.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { groupTotals, ctrGap, renderTests } from './tests-report.mjs';
import { TESTS, half, newFarmPage, SHARED_NAME_FARMS } from '../../src/data/tests.mjs';
import { loadPublishedFarms, loadSourcedFarms } from '../../src/data/farms.mjs';

const r = (date, path, clicks, impressions, position) => ({ keys: [date, `https://grassfed.food${path}`], clicks, impressions, position });
const [T1, T2] = TESTS;
const slugs = loadPublishedFarms().map((f) => f.slug);
const on = slugs.find((s) => newFarmPage(s) && !SHARED_NAME_FARMS.includes(s));
const off = slugs.find((s) => !newFarmPage(s));

test('the split is even, stable and covers every farm that raises its own animals', () => {
  for (const f of loadSourcedFarms()) assert.equal(T1.groups.filter((g) => g.match(`/farm/${f.slug}/`)).length, 0, f.slug);
  const n = slugs.filter(newFarmPage).length;
  assert.ok(n > slugs.length * 0.44 && n < slugs.length * 0.56, `${n} of ${slugs.length}`);
  assert.equal(half('bartl-farms', 'x'), half('bartl-farms', 'x'));
  for (const s of slugs) assert.equal(T1.groups.filter((g) => g.match(`/farm/${s}/`)).length, 1, s);
});

test('state pages fall in one T2 group and other pages in none', () => {
  assert.equal(T2.groups.find((g) => g.match('/bulk-beef/florida/')).name, 'Florida, with averages');
  assert.equal(T2.groups.find((g) => g.match('/bulk-beef/ohio/')).role, 'comparison');
  assert.equal([...T1.groups, ...T2.groups].filter((g) => g.match('/bulk-beef/') || g.match('/guides/x/') || g.match('/farms/ohio/')).length, 0);
});

test('raw milk state pages and the guide fall in one T4 group each', () => {
  const T4 = TESTS.find((t) => t.id === 'T4');
  assert.equal(T4.groups.find((g) => g.match('/raw-milk/ohio/')).role, 'changed');
  assert.equal(T4.groups.find((g) => g.match('/guides/raw-milk-laws-by-state/')).role, 'comparison');
  assert.equal(T4.groups.filter((g) => g.match('/dairy/ohio/') || g.match('/raw-milk/')).length, 0);
});

test('groupTotals weights position by impressions and counts days', () => {
  const t = groupTotals([r('2026-12-22', `/farm/${on}/`, 1, 10, 10), r('2026-12-23', `/farm/${on}/`, 0, 30, 6), r('2026-12-23', `/farm/${off}/`, 9, 9, 1)], T1.groups[0], '2026-12-22', '2026-12-25');
  assert.deepEqual([t.clicks, t.impressions, t.pages, t.days, t.perDay, t.position], [1, 40, 1, 4, 10, 7]);
});

test('ctrGap needs both groups', () => {
  assert.equal(ctrGap({ clicks: 0, impressions: 0 }, { clicks: 1, impressions: 10, ctr: 0.1 }), null);
  assert.ok(ctrGap({ clicks: 60, impressions: 2000, ctr: 0.03 }, { clicks: 30, impressions: 2000, ctr: 0.015 }) > 1.64);
});

test('renderTests says not started, too early, too few, then a verdict', () => {
  const before = [r('2026-12-22', `/farm/${on}/`, 1, 100, 9), r('2026-12-22', `/farm/${off}/`, 1, 100, 9), r('2026-12-22', '/bulk-beef/florida/', 0, 9, 60)];
  const at = (through, clicksOn, clicksOff) => renderTests({
    tests: TESTS, throughDate: through, generated: through,
    rows: [...before, ...(through >= T1.start ? [r(through, `/farm/${on}/`, clicksOn, 2000, 7), r(through, `/farm/${off}/`, clicksOff, 2000, 9), r(through, '/bulk-beef/florida/', 3, 150, 28)] : [])],
  });
  assert.match(at('2026-12-25', 0, 0), /Not started/);
  assert.match(at('2027-01-05', 60, 30), /Too early: 8 of at least 21 days/);
  assert.match(at('2027-01-28', 6, 3), /Too few clicks to judge: 6 against 3/);
  const done = at('2027-01-28', 60, 30);
  assert.match(done, /higher click rate/);
  assert.match(done, /Florida, with averages: average position 60\.0 before, 28\.0 after \(the earlier figure rests on only 9 impressions\)/);
  assert.match(done, /Texas, with averages: too few impressions/);
  assert.doesNotMatch(done, /\u2014|NaN|undefined/);
});

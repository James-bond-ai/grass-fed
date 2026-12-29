// Run with: node --test scripts/raw-milk/raw-milk.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRawMilkStates } from './check.mjs';
import { loadRawMilkStates, rawMilkStatePages, hasRawMilkPage, sellsRawMilk } from '../../src/data/raw-milk-states.mjs';
import { loadListedFarms } from '../../src/data/farms.mjs';
import { RAW_MILK } from '../../src/data/raw-milk.mjs';

const today = new Date().toISOString().slice(0, 10);
const all = loadRawMilkStates();

test('the file is valid', () => {
  assert.deepEqual(checkRawMilkStates(all, today).errors, []);
});

test('an uncited claim, an unknown source and a missing recheck date are errors', () => {
  const bad = structuredClone(all.ohio);
  bad.ways[0].src = [];
  bad.ways[1].src = ['nope'];
  delete bad.recheck_on;
  const { errors } = checkRawMilkStates({ ohio: bad }, today);
  assert.match(errors.join('\n'), /needs a source/);
  assert.match(errors.join('\n'), /unknown source nope/);
  assert.match(errors.join('\n'), /recheck_on/);
});

test('an overdue state is a warning, not an error, so it never blocks a deploy', () => {
  const r = checkRawMilkStates({ ohio: all.ohio }, '2027-06-01');
  assert.equal(r.errors.length, 0);
  assert.equal(r.warnings.length, 2);
});

test('states with a listed raw milk farm have a note on how it is sold, the rest say none is listed', () => {
  const farms = loadListedFarms().filter(sellsRawMilk);
  for (const st of rawMilkStatePages(all)) {
    const n = farms.filter((f) => f.state === st.abbr).length;
    assert.ok(n ? all[st.slug].farm_note : all[st.slug].no_farm_note, `${st.slug} has ${n}`);
  }
  assert.equal(hasRawMilkPage('OH'), true);
  assert.equal(hasRawMilkPage('TX'), false);
});

test('no page says raw milk is on store shelves where the 50-state table says it is not', () => {
  for (const st of rawMilkStatePages(all)) {
    const store = all[st.slug].ways.find((w) => /from a store/i.test(w.way) && w.ok === 'yes');
    if (store) assert.match(RAW_MILK[st.abbr].category, /^Retail sales/, st.slug);
  }
});

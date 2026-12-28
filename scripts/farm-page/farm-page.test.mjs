// Run with: node --test scripts/farm-page/farm-page.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { farmTitle, farmDescription, farmIntro, sells } from '../../src/data/farm-page.mjs';
import { loadPublishedFarms } from '../../src/data/farms.mjs';

const farms = loadPublishedFarms();

test('every farm gets a title and description that fit, with no gaps', () => {
  for (const f of farms) {
    const t = farmTitle(f);
    const d = farmDescription(f);
    const i = farmIntro(f);
    assert.ok(t.startsWith(`${f.farm_name}, ${f.city}, ${f.state}`), t);
    if (t !== `${f.farm_name}, ${f.city}, ${f.state}`) assert.ok(t.length <= 65, t);
    assert.ok(d.length >= 70 && d.length <= 160, `${d.length} ${d}`);
    for (const s of [t, d, i]) assert.doesNotMatch(s, /undefined|null|\u2014| ,|\.\.| {2}|: \.|dairy-/, s);
  }
});

test('titles and descriptions stay unique', () => {
  for (const make of [farmTitle, farmDescription]) assert.equal(new Set(farms.map(make)).size, farms.length);
});

test('nothing is claimed that the listing does not say', () => {
  for (const f of farms) {
    const all = `${farmTitle(f)} ${farmDescription(f)} ${farmIntro(f)}`.replaceAll(f.farm_name, '');
    if (!f.bulk_shares) assert.doesNotMatch(all, /bulk shares|quarter/i, f.slug);
    if (/nationwide shipping/i.test(all)) assert.ok(f.delivery?.ships_to === 'nationwide' || f.sales_channels.includes('ships-nationwide'), f.slug);
    if (/grass-finished/.test(all)) assert.ok(['grass-finished', 'both'].includes(f.feeding_claim?.category), f.slug);
  }
});

test('dairy farms are named by what they sell', () => {
  assert.deepEqual(sells({ species: ['dairy-cow', 'dairy-goat', 'beef'], dairy_products: ['raw-milk', 'cheese', 'butter'] }), ['raw milk', 'cheese', 'beef']);
  assert.deepEqual(sells({ species: ['dairy-cow'], dairy_products: [] }), ['dairy']);
});

// Run with: node --test scripts/near/near.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { choosePlaces, placeSlug } from '../../src/data/near.mjs';

// Farms placed at small offsets north of a point; 0.1 degree of latitude is about 6.9 miles.
const farm = (slug, lat, lng, species = ['beef']) => ({ farm: { slug, farm_name: slug, species }, coords: { lat, lng } });
const ring = (prefix, lat, lng, k, species) => Array.from({ length: k }, (_, i) => farm(`${prefix}${i}`, lat + 0.1 * (i + 1), lng, species));

const BIG = { name: 'Big City', st: 'TX', population: 900000, lat: 30, lng: -97, slug: 'big-city-tx' };
const SUBURB = { name: 'Suburb', st: 'TX', population: 90000, lat: 30.1, lng: -97, slug: 'suburb-tx' };
const FAR = { name: 'Far Town', st: 'TX', population: 60000, lat: 33, lng: -97, slug: 'far-town-tx' };

test('a city needs five beef farms within 60 miles', () => {
  assert.equal(choosePlaces([BIG], ring('b', 30, -97, 4)).length, 0);
  const [p] = choosePlaces([BIG], [...ring('b', 30, -97, 5), farm('dairy', 30.05, -97, ['dairy-cow'])]);
  assert.deepEqual(p.beef.map((x) => x.farm.slug), ['b0', 'b1', 'b2', 'b3', 'b4']);
  assert.deepEqual(p.other.map((x) => x.farm.slug), ['dairy']);
  assert.ok(p.beef[0].miles < p.beef[4].miles);
});

test('farms beyond 60 miles do not count', () => {
  assert.equal(choosePlaces([BIG], ring('x', 31, -97, 6)).length, 0); // 69 to 104 miles north
});

test('a suburb near a larger city with a page is skipped, a distant city is kept', () => {
  const farms = [...ring('b', 30, -97, 6), ...ring('f', 33, -97, 5)];
  const out = choosePlaces([SUBURB, FAR, BIG], farms);
  assert.deepEqual(out.map((p) => p.slug), ['big-city-tx', 'far-town-tx']);
});

test('a city whose farms are mostly on another page is skipped', () => {
  const mid = { name: 'Mid', st: 'TX', population: 100000, lat: 30.45, lng: -97, slug: 'mid-tx' }; // 31 miles away
  const farms = ring('b', 30, -97, 8);
  assert.deepEqual(choosePlaces([BIG, mid], farms).map((p) => p.slug), ['big-city-tx']);
});

test('placeSlug', () => {
  assert.equal(placeSlug('New York City', 'NY'), 'new-york-city-ny');
  assert.equal(placeSlug('Washington', 'DC'), 'washington-dc');
  assert.equal(placeSlug("Coeur d'Alene", 'ID'), 'coeur-d-alene-id');
});

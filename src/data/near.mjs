// "Grass-fed beef near {city}" pages, worked out at build time from the farm
// data and data/places/us-cities.json (see data/places/README.md).
//
// A city gets a page only when it has something real to show:
//   - at least MIN_FARMS published farms selling beef are based within
//     RADIUS_MILES of the city centre (straight line), and
//   - it is not within SPACING_MILES of a larger city that already has a page,
//     and at most MAX_OVERLAP of its farms are already on such a page.
// Cities are taken largest first, so a suburb never takes the place of its
// city. The page list follows the farm data on every build.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPublishedFarms, loadSourcedFarms } from './farms.mjs';
import { farmCoords, milesBetween } from './geo.mjs';
import { STATE_BY_ABBR } from './states.mjs';

export const RADIUS_MILES = 60;
export const MIN_FARMS = 5;
export const SPACING_MILES = 25;
export const MAX_OVERLAP = 0.8;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PLACES = path.join(ROOT, 'data', 'places', 'us-cities.json');

const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const placeSlug = (name, st) => `${slugify(name)}-${st.toLowerCase()}`;

export function loadPlaces() {
  if (!fs.existsSync(PLACES)) return [];
  return JSON.parse(fs.readFileSync(PLACES, 'utf8'))
    .filter(([, st]) => STATE_BY_ABBR[st])
    .map(([name, st, population, lat, lng]) => ({ name, st, population, lat, lng, slug: placeSlug(name, st) }));
}

const sellsBeef = (f) => (f.species ?? []).includes('beef');

// Pure: farms are { farm, coords } with coords { lat, lng }.
export function choosePlaces(places, located, opts = {}) {
  const { radius = RADIUS_MILES, min = MIN_FARMS, spacing = SPACING_MILES, overlap = MAX_OVERLAP } = opts;
  const chosen = [];
  for (const p of [...places].sort((a, b) => b.population - a.population)) {
    const nearby = located
      .map(({ farm, coords }) => ({ farm, miles: milesBetween(p, coords) }))
      .filter((x) => x.miles <= radius)
      .sort((a, b) => a.miles - b.miles || a.farm.farm_name.localeCompare(b.farm.farm_name));
    const beef = nearby.filter((x) => sellsBeef(x.farm));
    if (beef.length < min) continue;
    if (chosen.some((c) => milesBetween(p, c) < spacing)) continue;
    const slugs = new Set(beef.map((x) => x.farm.slug));
    if (chosen.some((c) => c.beef.filter((x) => slugs.has(x.farm.slug)).length / beef.length >= overlap)) continue;
    chosen.push({ ...p, beef, other: nearby.filter((x) => !sellsBeef(x.farm)) });
  }
  return chosen;
}

let cache;
export function nearPages() {
  if (!cache) {
    const located = loadPublishedFarms()
      .map((farm) => ({ farm, coords: farmCoords(farm) }))
      .filter((x) => x.coords);
    cache = choosePlaces(loadPlaces(), located);
  }
  return cache;
}

// Beef farms in the "Sourced from other farms" category within the radius, nearest
// first. Listed apart on the city page and never counted towards MIN_FARMS.
export function sourcedNear(page, radius = RADIUS_MILES) {
  return loadSourcedFarms()
    .filter(sellsBeef)
    .map((farm) => { const c = farmCoords(farm); return { farm, miles: c ? milesBetween(page, c) : Infinity }; })
    .filter((x) => x.miles <= radius)
    .sort((a, b) => a.miles - b.miles);
}

// Pages for cities in a state, largest first.
export const nearPagesInState = (abbr) => nearPages().filter((p) => p.st === abbr);

// Other city pages within `miles` of a page, nearest first.
export function nearbyPlaces(page, miles = 150, limit = 6) {
  return nearPages()
    .filter((p) => p.slug !== page.slug)
    .map((p) => ({ p, d: milesBetween(page, p) }))
    .filter((x) => x.d <= miles)
    .sort((a, b) => a.d - b.d)
    .slice(0, limit)
    .map((x) => x.p);
}

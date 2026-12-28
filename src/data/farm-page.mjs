// Search title, description and opening paragraph for a farm's page, built only
// from its listing. Used on the pages in test T1 (see src/data/tests.mjs).
// Nothing here may say more than the listing does: feeding is always given as
// the farm's own claim, and a detail that isn't in the listing is left out.
import { STATE_BY_ABBR, DAIRY_PRODUCTS, reach } from './states.mjs';
import { fmtDate } from './format.mjs';

const TITLE_MAX = 65; // about what Google shows; Base.astro adds the site name when it fits
const DESC_MAX = 160;

const list = (items) => (items.length < 2 ? items.join('') : items.length === 2 ? items.join(' and ') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

// What the farm sells, in the words people search: "beef", "raw milk", "eggs".
export function sells(farm) {
  const out = [];
  for (const s of farm.species ?? []) {
    if (!s.startsWith('dairy-')) out.push(s);
    else if (!out.includes('dairy')) out.push('dairy');
  }
  const dairy = farm.dairy_products ?? [];
  if (out.includes('dairy') && dairy.length) {
    const names = dairy.slice(0, 2).map((d) => (DAIRY_PRODUCTS[d] ?? d).toLowerCase());
    out.splice(out.indexOf('dairy'), 1, ...names);
  }
  return out;
}

export function farmTitle(farm) {
  const base = `${farm.farm_name}, ${farm.city}, ${farm.state}`;
  const goods = sells(farm);
  const tails = [];
  // Longest first; the first one that fits is used.
  for (let n = Math.min(4, goods.length); n > 0; n--) {
    if (farm.bulk_shares) tails.push(list([...goods.slice(0, n), 'bulk shares']));
    tails.push(list(goods.slice(0, n)));
  }
  const fit = tails.find((t) => `${base}: ${t}`.length <= TITLE_MAX);
  return fit ? `${base}: ${fit}` : base;
}

const FEEDS = {
  'grass-finished': 'grass-fed and grass-finished',
  'grass-fed': 'grass-fed',
  'grain-finished': 'grass-fed and finished on grain',
  both: 'grass-fed, with both grass-finished and grain-finished meat for sale',
  pastured: 'pasture-raised',
};
export const feedingWords = (farm) => FEEDS[farm.feeding_claim?.category] ?? '';

// How people get the food: only what the listing records.
export function gettingIt(farm) {
  const ch = farm.sales_channels ?? [];
  const r = reach(farm);
  const out = [];
  if (ch.includes('on-farm-store')) out.push('farm store');
  else if (ch.includes('farm-pickup')) out.push('farm pickup');
  if ((farm.farmers_markets ?? []).length || ch.includes('farmers-market')) out.push('farmers markets');
  if (r.localAreas.length || r.radius || ch.includes('local-delivery')) out.push('local delivery');
  if (r.nationwide) out.push('nationwide shipping');
  else if (r.shipsTo.size) out.push(r.shipsTo.size === 1 ? `shipping to ${STATE_BY_ABBR[[...r.shipsTo][0]]?.name}` : `shipping to ${r.shipsTo.size} states`);
  else if (ch.includes('ships-regional')) out.push('shipping to some states');
  if (ch.includes('csa')) out.push('CSA shares');
  return out;
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function farmDescription(farm) {
  const st = STATE_BY_ABBR[farm.state];
  const goods = sells(farm);
  const get = gettingIt(farm);
  const feeds = feedingWords(farm);
  const sentences = [
    `${goods.length ? cap(list(goods.slice(0, 4))) : 'Farm products'} from ${farm.farm_name} in ${farm.city}, ${st.name}.`,
    get.length ? `${cap(list(get.slice(0, 3)))}.` : '',
    farm.bulk_shares ? 'Quarter, half or whole animals.' : '',
    feeds ? `Feeding claim: ${feeds}.` : '',
    `Checked ${fmtDate(farm.last_verified_at)}.`,
  ].filter(Boolean);
  let out = '';
  for (const s of sentences) if (`${out} ${s}`.trim().length <= DESC_MAX) out = `${out} ${s}`.trim();
  // A farm with a very long name can leave no room for the first sentence.
  return out || `${farm.farm_name} in ${farm.city}, ${st.name}.`.slice(0, DESC_MAX);
}

// The opening paragraph: what the farm is, what it sells, how to get it.
export function farmIntro(farm) {
  const st = STATE_BY_ABBR[farm.state];
  const goods = sells(farm);
  const get = gettingIt(farm);
  const feeds = feedingWords(farm);
  const r = reach(farm);
  const out = [`${farm.farm_name} is in ${farm.city}, ${st.name}${goods.length ? `, and sells ${list(goods)} direct to the public` : ''}.`];
  if (farm.bulk_shares) out.push('You can buy a quarter, half or whole animal.');
  if (get.length) out.push(`Ways to get it: ${list(get)}.`);
  const areas = r.localAreas.filter((a) => a.length <= 30 && !/[.;:]/.test(a));
  if (areas.length && areas.length === r.localAreas.length && areas.length <= 4) out.push(`Delivery area: ${list(areas)}.`);
  // The claim may cover only some of the animals, so don't say which.
  if (feeds) out.push(`Its own feeding claim, in short: ${feeds}.`);
  return out.join(' ');
}

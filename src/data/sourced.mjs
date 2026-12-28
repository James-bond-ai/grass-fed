// "Sourced from other farms": farms that buy in young animals, or sell meat or
// dairy from animals another farm raised. They are listed apart from farms that
// raise their own, and every page says where the animals come from.
// Listing rules: ops/agents/listing-rules.md, "Farms that source animals".
import { loadSourcedFarms } from './farms.mjs';
import { SPECIES, servesState } from './states.mjs';

export const SOURCED_PATH = '/sourced/';
export const SOURCED_NAME = 'Sourced from other farms';

export const SOURCE_TYPES = {
  'bought-in': { label: 'Bought young, raised here', help: 'The farm buys young animals from other farms or ranches, then raises or finishes them on its own land.' },
  'partner-raised': { label: 'Raised by a partner farm', help: 'Another farm or ranch raises the animals, and this farm sells the meat or milk.' },
  mixed: { label: 'Own and partner animals', help: 'Some of the animals are the farm\u2019s own and some come from other farms.' },
};
export const sourceType = (f) => SOURCE_TYPES[f.animal_source?.type] ?? SOURCE_TYPES.mixed;

const words = (keys) => {
  const w = keys.map((k) => (SPECIES[k] ?? k).toLowerCase());
  return w.length < 2 ? w.join('') : `${w.slice(0, -1).join(', ')} and ${w.at(-1)}`;
};
// "beef and pork": what comes, in part or in full, from other farms.
export const sourcedSpecies = (f) => words(f.animal_source?.species ?? []);
// "chicken and eggs": listed animals the farm raises itself. Empty when there are none.
export const ownSpecies = (f) => words((f.species ?? []).filter((s) => !(f.animal_source?.species ?? []).includes(s)));

// Sourced farms selling any of these species; all of them when no species is given.
export function sourcedSelling(species) {
  const all = loadSourcedFarms();
  return species ? all.filter((f) => (f.species ?? []).some((s) => species.includes(s))) : all;
}
// Sourced farms based in a state, then those elsewhere that ship there.
export function sourcedForState(abbr, farms = loadSourcedFarms()) {
  return [...farms.filter((f) => f.state === abbr), ...farms.filter((f) => f.state !== abbr && servesState(f, abbr))];
}

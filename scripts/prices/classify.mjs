// Turns a farm shop's product list into one price per product for that farm,
// in the same unit for every farm. Anything unclear is left out: no weight, a
// deposit, a mixed box, a subscription, organ blends, or beef that isn't
// described as grass-fed.
export const PRODUCTS = {
  'ground-beef': { group: 'beef', unit: 'lb', range: [5, 25], maxLb: 5, yes: /\b(ground beef|hamburger|burger meat|beef,? ground)\b/i, no: /patt(y|ies)|sausage|steak|\bfat\b|^free\b/i },
  ribeye: { group: 'beef', unit: 'lb', range: [12, 75], maxLb: 4, yes: /\brib[ -]?eye/i, no: /roast|cap\b|tomahawk|cowboy|whole|burger|ground/i },
  'strip-steak': { group: 'beef', unit: 'lb', range: [12, 70], maxLb: 4, yes: /\b(new york|ny|n\.y\.|kansas city|kc)\b.*\b(strip|steak)|strip (loin )?steak/i, no: /roast|whole|burger|ground|stir|strips\b|sirloin|slices|sandwich/i },
  'sirloin-steak': { group: 'beef', unit: 'lb', range: [8, 50], maxLb: 4, yes: /\bsirloin\b/i, no: /\btips?\b|roast|ground|burger|kabob|cap\b|picanha|culotte|coulotte|\btri|flap|bavette|whole|ball|filet|sizzler|\bny\b|new york/i },
  filet: { group: 'beef', unit: 'lb', range: [18, 90], maxLb: 3, yes: /\bfilet mignon\b|\btenderloin (steak|filet)|^filet steak/i, no: /roast|whole|burger|ground|\btips?\b|tail|chain|medallion|teres|denver|sirloin|salmon/i },
  'chuck-roast': { group: 'beef', unit: 'lb', range: [6, 35], maxLb: 7, yes: /\bchuck\b.*\broast\b/i, no: /ground|burger|steak/i },
  brisket: { group: 'beef', unit: 'lb', range: [6, 35], maxLb: 18, yes: /\bbrisket\b/i, no: /ground|burger|blend|corned|smoked|cooked|bacon|jerky|hot dog|sausage|london broil/i },
  'stew-meat': { group: 'beef', unit: 'lb', range: [6, 30], maxLb: 5, yes: /\b(stew (meat|beef)|beef stew)\b/i, no: /kit|soup|cooked|ready|bone/i },
  'ground-pork': { group: 'pork', unit: 'lb', range: [4, 25], maxLb: 5, yes: /\b(ground pork|pork,? ground)\b/i, no: /patt(y|ies)|sausage|season|chorizo|brat/i },
  'pork-chops': { group: 'pork', unit: 'lb', range: [6, 35], maxLb: 5, yes: /\bpork\b.*\bchops?\b|^chops?,? pork/i, no: /smoked|cured|marinat/i },
  bacon: { group: 'pork', unit: 'lb', range: [6, 35], maxLb: 3, yes: /\bbacon\b/i, no: /\b(beef|lamb|turkey|duck|burger|brat|ends|pieces|bits|jowl|sausage|cheddar|cheese|jam|ranch|grease|fat|lard|wrapped|canadian|cottage|shoulder|buckboard|uncured pork belly|dog|treat|jerky|stick|hot|dip|salt|seasoning|cure|ground)\b/i },
  'ground-lamb': { group: 'lamb', unit: 'lb', range: [6, 35], maxLb: 5, yes: /\b(ground lamb|lamb,? ground|lamb burger)\b/i, no: /patt(y|ies)|sausage|season|merguez/i },
  'lamb-chops': { group: 'lamb', unit: 'lb', range: [12, 65], maxLb: 4, yes: /\blamb\b.*\bchops?\b/i, no: /shoulder|sirloin|leg|blade|arm|neck|round|marinat|frenched rack/i },
  'whole-chicken': { group: 'poultry', unit: 'lb', range: [3, 15], maxLb: 8, yes: /\bwhole\b.*\bchickens?\b|\bchickens?,? whole\b|\bwhole broiler/i, no: /smoked|ground|cut[ -]?up|pieces|wing|leg|breast|stew|hen|rotisserie|eight|8[ -]?way|halved/i },
  'chicken-breast': { group: 'poultry', unit: 'lb', range: [7, 35], maxLb: 6, yes: /\bchicken\b.*\bbreasts?\b|\bbreasts?,? chicken/i, no: /bone[ -]in|smoked|ground|tender|sausage|marinat|cooked|jerky|split|skin[ -]on|airline/i },
  eggs: { group: 'eggs', unit: 'dozen', range: [3, 16], yes: /\beggs?\b/i, no: /duck|goose|quail|turkey|guinea|hatch|fertil|noodle|pasta|powder|dried|steak|bundle|ball|roll|easter|donat|pullet|small|plant|bite|salad|nog|carton|basket|set\b|pet|pickled|tagliolini|apron|holder/i },
  'raw-milk': { group: 'dairy', unit: 'half gallon', range: [2.5, 16], yes: /\braw\b.*\bmilk\b|\bmilk\b.*\braw\b/i, no: /cheese|goat|sheep|soap|kefir|yogurt|butter|cream|pet|colostrum|chocolate|powder|gouda|cheddar|feta|skim/i },
};
const MIXED = /\b(box|bundle|sampler|variety|combo|package deal|subscription|subscribe|share|csa|club|deposit|reserv|pre-?order|gift|donat|balance|wholesale|restaurant|case|kit|bulk|half (beef|cow|hog|pig)|quarter (beef|cow)|assort|mix(ed)?|season(ed|ing)|marinat|jerky|broth|cooked|dog|pet|membership|ticket|class|refill|sticker|shirt|recipe)\b/i;
const ORGAN = /primal|ancestral|ancestor|caveman|organ\b|organs\b|liver|heart|kidney|keto|nose to tail|\bblend with\b/i;
const OTHER_MEAT = { beef: /\b(bison|buffalo|lamb|pork|elk|venison|yak|goat|chicken|turkey|veal|mutton|hog)\b/i, pork: /\b(beef|lamb|chicken|turkey|bison)\b/i, lamb: /\b(beef|pork|goat|bison)\b/i, poultry: /\b(beef|pork|lamb|turkey|duck)\b/i, eggs: /$^/, dairy: /$^/ };
const GRAIN = /\b(grain|corn|barley|grain and grass)[ -]*(fed|finish\w*|supplement\w*)\b|finish\w* (on|with|out on) (\w+ ){0,4}(grain|corn|barley)/i;
const NO_GRAIN = /\b(no|never|not|without|zero|free of|free from)\b[^.!]{0,60}\b(grain|corn)/i;
const GRASS = /\b(grass[ -]*(and[ -]*)?finish\w*|100% ?grass|grass[ -]*fed)\b/i;
const BOUGHT_IN = /\b(sourced from|partner (farm|ranch)|neighbou?r(ing)? (farm|ranch)|raised by (our )?(friend|neighbou?r|partner)|from our friends)/i;

const num = (s) => {
  if (/^one$/i.test(s)) return 1;
  const m = s.trim().match(/^(?:(\d+)[ -])?(\d+)\/(\d+)$/);
  return m ? Number(m[1] ?? 0) + Number(m[2]) / Number(m[3]) : Number(s);
};
const N = String.raw`(?:\d+[ -])?\d+\/\d+|\d*\.?\d+|one`;
const LB = String.raw`(?:lbs?|pounds?|#)(?![a-z])`;
const OZ = String.raw`(?:oz|ounces?)(?![a-z])`;
// The weight in pounds a piece of text states, or null when it states none or
// more than one. A range counts as its middle.
export function pounds(text) {
  const s = ` ${text.replace(/[\u2013\u2014]/g, '-').replace(/\b\d{2} ?\/ ?\d{1,2}\b/g, ' ').replace(/,/g, ' ')} `; // 80/20 is lean to fat
  const found = [];
  const re = new RegExp(`(?<![\\d./$])(${N})\\s*(${LB}|${OZ})?\\.?\\s*(?:-|to)\\s*(${N})[\\s-]*(${LB}|${OZ})|(?<![\\d./$])(${N})[\\s-]*(${LB}|${OZ})`, 'gi');
  for (const m of s.matchAll(re)) {
    const unit = (u) => (/^(oz|ounce)/i.test(u) ? 16 : 1);
    if (m[3]) found.push((num(m[1]) / unit(m[2] ?? m[4]) + num(m[3]) / unit(m[4])) / 2);
    else found.push(num(m[5]) / unit(m[6]));
  }
  const all = [...new Set(found.map((x) => Math.round(x * 1000) / 1000))].filter((x) => x > 0);
  return all.length === 1 ? all[0] : all.length === 2 && Math.abs(all[0] - all[1]) < 0.02 ? all[0] : null;
}
const PER_LB = /(\/|\bper |\ba |\bprice by the )\s*(lb|pound|#)s?\b|\(lb\)|\bby the pound\b/i;
const DOLLAR_LB = /\$\s*(\d+(?:\.\d{1,2})?)\s*(?:\/|per|a|each)\s*(?:lb|pound|#)/i;
const MULTI = /\b([2-9]|\d{2,})\s*[- ]?(packs?|pkgs?|pk|packages|count|ct)\b|\bpack of ([2-9]|\d{2,})|\b([2-9]|\d{2,})\s*x\b|\bx\s*([2-9]|\d{2,})\b|\bdozen\b/i;

// The price of one pound of an item, or null.
export function perPound(item, rule, isGround) {
  const name = `${item.title} ${item.option}`;
  const stated = name.match(DOLLAR_LB);
  if (stated) return Number(stated[1]);
  if (MULTI.test(name)) return null;
  // "Up to 0.8 lb" is a ceiling, not a weight. With two or more steaks in a pack,
  // shops differ on whether the weight is for one steak or the pack.
  if (/\bup to\b/i.test(name) || /\b([2-9]|two|three|four) ?(x |bone-in |boneless |tenderloin )?(steaks?|chops?|per pack|\/ ?pkg|ct)\b/i.test(name)) return null;
  const lb = pounds(item.option) ?? pounds(item.title);
  if (lb) return lb > rule.maxLb || lb < 0.3 ? null : item.price / lb;
  if (new RegExp(`\\d\\s*(${LB}|${OZ})`, 'i').test(name)) return null; // states a weight we couldn't settle
  if (PER_LB.test(name)) return item.price;
  const inText = item.text.match(DOLLAR_LB);
  if (inText) return Number(inText[1]);
  if (isGround && /\b(1|one)[ -]?(lb|pound)s?\b\.? ?(pack|package|pkg|tube|chub|brick|bag|roll|vacuum|each|portion|of )|\b(packed|packaged|sold|comes|wrapped|frozen)\b[^.]{0,25}\b(1|one)[ -]?(lb|pound)\b/i.test(item.text)) return item.price;
  if (isGround && item.grams >= 430 && item.grams <= 480) return item.price;
  if (isGround) return null;
  const m = item.text.match(new RegExp(`(?:approx\\w*|about|average\\w*|avg\\.?|weigh\\w*|~)\\s*(?:weight)?:?\\s*(?:is |of |are |between )?(?:approx\\w* |about )?((?:${N})(?:\\s*(?:${LB}|${OZ}))?\\.?(?:\\s*(?:-|to|and)\\s*(?:${N}))?[\\s-]*(?:${LB}|${OZ}))`, 'i'));
  const t = m && pounds(m[1].replace(/ and /, ' - '));
  return t && t <= rule.maxLb && t >= 0.3 ? item.price / t : null;
}
export function perDozen(item) {
  const name = `${item.title} ${item.option}`;
  if (/\bhalf[ -]?(a )?dozen|1\/2 dozen|\b6 ?(ct|count|pack|eggs)|flat|tray|week|month/i.test(name)) return null;
  const many = name.match(/\b(\d+(?:\.\d+)?)\s*(?:dozen|doz|dz)\b/i);
  if (many) return Number(many[1]) === 1 ? item.price : null;
  if (/\b(one |a |per |\/ ?)?(dozen|doz|dz)\b|\b12[ -]?(ct|count|pack|eggs)?\b/i.test(name)) return item.price;
  if (/\b(\d{2,})\b/.test(name)) return null;
  return /\b(1|one|a|per|by the) dozen\b|\bdozen eggs\b/i.test(item.text) ? item.price : null;
}
// Milk is compared by the half gallon, the size most farms sell. A gallon
// usually costs less than two halves, so gallons are left out.
export function perHalfGallon(item) {
  const name = `${item.title} ${item.option}`;
  return /\bhalf[ -]?gal|1\/2 ?gal|\b0?\.5 ?gal|\b64 ?oz/i.test(name) && !/deposit|jar|glass/i.test(name) ? item.price : null;
}
const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// Whether this farm's beef counts as grass-fed, item by item. A farm whose
// whole herd is grass-fed or grass-finished counts unless the item says grain;
// a farm that sells both counts only where the item itself says grass.
function grassBeef(farm, item) {
  const claim = farm.feeding_claim?.category;
  const words = `${item.title} ${item.option} ${item.text}`;
  if (GRAIN.test(words) && !NO_GRAIN.test(words)) return false;
  if (claim === 'grass-finished' || claim === 'grass-fed') return true;
  return claim === 'both' && GRASS.test(`${item.title} ${item.option}`) ;
}
const SPECIES = { beef: 'beef', pork: 'pork', lamb: 'lamb', poultry: 'poultry', eggs: 'eggs', dairy: 'dairy-cow' };

export function farmPrices(farm, items) {
  const out = {};
  for (const [key, rule] of Object.entries(PRODUCTS)) {
    if (!(farm.species ?? []).includes(SPECIES[rule.group])) continue;
    const hits = [];
    for (const item of items) {
      const name = `${item.title} ${item.option}`;
      if (!(item.price > 0) || (item.price_high && item.price_high > item.price * 1.05)) continue;
      if (!rule.yes.test(item.title) || rule.no.test(name) || MIXED.test(name) || ORGAN.test(name)) continue;
      if (OTHER_MEAT[rule.group].test(name) || BOUGHT_IN.test(item.text)) continue;
      if (/\bwagyu\b/i.test(name) && rule.group === 'beef' && !GRASS.test(`${name} ${item.text}`)) continue;
      if (rule.group === 'beef' && !grassBeef(farm, item)) continue;
      const price = rule.unit === 'lb' ? perPound(item, rule, key.startsWith('ground-') || key === 'stew-meat') : rule.unit === 'dozen' ? perDozen(item) : perHalfGallon(item);
      if (price == null || !(price >= rule.range[0] && price <= rule.range[1])) continue; // no weight, or a mistake or a different product
      hits.push({ price, available: item.available, item });
    }
    // What a shopper could buy that day, or the posted prices when all of it is sold out.
    const use = hits.some((h) => h.available) ? hits.filter((h) => h.available) : hits;
    if (use.length) out[key] = { price: Math.round(median(use.map((h) => h.price)) * 100) / 100, items: use.length, in_stock: use[0].available, example: use[0].item };
  }
  return out;
}

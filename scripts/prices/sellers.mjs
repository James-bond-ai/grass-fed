// Seller prices in guides: what to reread, and whether the list matches the guides.
// node scripts/prices/sellers.mjs   lists the pages when a recheck is due
import fs from 'node:fs';
import path from 'node:path';
import { loadSellerPrices, recheckDue, showsPrice, PACES } from '../../src/data/seller-prices.mjs';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PRICE = /^\$\d[\d,]*(\.\d{2})?$/;
// A figure counts as shown only when it isn't part of a longer one.
export const shows = (text, figure) => new RegExp(`${figure.replace(/[$.]/g, '\\$&')}(?![\\d]|[.,]\\d)`).test(text);

// articles: { slug: { kind, body } }
export function checkSellers(data, articles, today) {
  const errors = [];
  const warnings = [];
  if (!PACES[data.pace]) errors.push(`pace must be ${Object.keys(PACES).join(' or ')}`);
  if (data.last_recheck != null && (!DATE.test(data.last_recheck) || data.last_recheck > today)) errors.push('last_recheck must be a past date, YYYY-MM-DD');
  const seen = new Set();
  for (const p of data.pages) {
    const e = (m) => errors.push(`${p.guide} ${p.url}: ${m}`);
    const a = articles[p.guide];
    if (!a) { e('no published guide with this name'); continue; }
    if (seen.has(`${p.guide} ${p.url}`)) e('listed twice');
    seen.add(`${p.guide} ${p.url}`);
    if (!p.seller || !/^https:\/\/\S+\.\S+/.test(p.url ?? '')) e('needs seller and url');
    if (!DATE.test(p.read_on ?? '') || p.read_on > today) e('read_on must be a past date, YYYY-MM-DD');
    const figures = Object.entries(p.figures ?? {});
    if (!figures.length) e('needs figures');
    for (const [name, v] of figures) {
      if (!PRICE.test(v)) e(`"${name}" should look like $12.50`);
      else if (!shows(a.body, v)) e(`"${name}" is ${v} here, but the guide doesn't show ${v}`);
    }
    const age = Math.floor((Date.parse(today) - Date.parse(p.read_on)) / 86400000);
    if (age > 75) warnings.push(`${p.guide}: ${p.seller} prices not read for ${age} days (${p.url})`);
  }
  const listed = new Set(data.pages.map((p) => p.guide));
  for (const [slug, a] of Object.entries(articles)) if (a.kind !== 'guide' && showsPrice(a.body) && !listed.has(slug)) warnings.push(`${slug} shows seller prices but has no entry in data/prices/sellers.json, so they won't be rechecked`);
  return { errors, warnings };
}

if (process.argv[1]?.endsWith(path.join('prices', 'sellers.mjs'))) {
  const data = loadSellerPrices();
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
  if (!recheckDue(data, today)) console.log(`Not due. Pace: ${data.pace}. Last recheck: ${data.last_recheck}.`);
  else {
    const byUrl = Map.groupBy(data.pages, (p) => p.url);
    console.log(`DUE. Pace: ${data.pace}. ${byUrl.size} pages to read.`);
    for (const [url, ps] of byUrl) {
      console.log(`\n${ps[0].seller}: ${url}`);
      for (const p of ps) console.log(`  ${p.guide} (read ${p.read_on}): ${Object.entries(p.figures).map(([k, v]) => `${k} ${v}`).join('; ')}`);
    }
  }
}

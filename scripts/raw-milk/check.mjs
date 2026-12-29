// Checks data/raw-milk-states.json. Called by scripts/validate.mjs.
import { STATES } from '../../src/data/states.mjs';
import { OK, STALE_DAYS } from '../../src/data/raw-milk-states.mjs';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const URL_OK = /^https?:\/\/\S+\.\S+/;

export function checkRawMilkStates(all, today) {
  const errors = [];
  const warnings = [];
  for (const [slug, s] of Object.entries(all)) {
    const e = (m) => errors.push(`${slug}: ${m}`);
    if (!STATES.some((x) => x.slug === slug)) e('no state with this slug');
    if (!DATE.test(s.checked ?? '') || s.checked > today) e('checked must be a past date, YYYY-MM-DD');
    else {
      const age = Math.floor((Date.parse(today) - Date.parse(s.checked)) / 86400000);
      if (age > STALE_DAYS) warnings.push(`${slug}: raw milk law last checked ${age} days ago; the page now tells readers it is due for a recheck`);
    }
    if (!DATE.test(s.recheck_on ?? '') || s.recheck_on <= s.checked) e('recheck_on must be a date after checked');
    else if (s.recheck_on < today) warnings.push(`${slug}: raw milk law was due for a recheck on ${s.recheck_on}`);
    for (const k of ['verdict', 'answer', 'description']) if (!s[k]?.trim()) e(`missing ${k}`);
    if ((s.description ?? '').length > 160) e(`description is ${s.description.length} characters; keep it to 160`);
    if (!s.ask?.text || !URL_OK.test(s.ask?.url ?? '')) e('ask needs text and url, the state page to check with');
    if (!(s.farm_note || s.no_farm_note)) e('needs farm_note or no_farm_note');
    if (!s.unconfirmed?.length) e('unconfirmed must list what could not be confirmed');
    if (/\u2014/.test(JSON.stringify(s))) e('contains an em dash');
    for (const [k, v] of Object.entries(s.sources ?? {})) if (!v.label || !v.title || !URL_OK.test(v.url ?? '')) e(`source ${k} needs a label, title and url`);
    const used = new Set();
    const cite = (keys, where) => {
      for (const k of keys ?? []) { used.add(k); if (!s.sources?.[k]) e(`${where}: unknown source ${k}`); }
    };
    if (!s.ways?.length) e('no ways listed');
    for (const w of s.ways ?? []) {
      if (!w.way || !w.text) e('each way needs way and text');
      if (!(w.ok in OK)) e(`"${w.way}": ok must be one of ${Object.keys(OK).join(', ')}`);
      if (!w.src?.length) e(`"${w.way}": needs a source`);
      cite(w.src, w.way);
    }
    for (const x of s.sections ?? []) for (const p of x.p ?? []) cite(p.src, x.h);
    for (const k of Object.keys(s.sources ?? {})) if (!used.has(k)) e(`source ${k} is never cited`);
  }
  return { errors, warnings };
}

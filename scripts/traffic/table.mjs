// Pure helpers for the GA4 traffic job: turn Data API rows into monthly
// figures and merge them into the table in ops/traffic.md.
// No network access here, so these can be tested on their own.

export const JOB_NAME = 'GA4 job';
export const TARGET_COUNTRIES = ['US', 'GB', 'CA', 'AU', 'NZ']; // GA4 reports the UK as GB

const HEADER = '| Month | Sessions | Pageviews | Share from US/UK/CA/AU/NZ | Entered by |';
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const num = (v) => Number(v ?? 0) || 0;

// GA4 yearMonth is "202612"; the table uses "2026-12".
export const toMonthKey = (yearMonth) => `${yearMonth.slice(0, 4)}-${yearMonth.slice(4, 6)}`;

// Reads the month a table row is about, whether written as "2026-12",
// "2026-12 (through Dec 21)", "December 2026" or "Dec 2026".
export function monthKeyOf(cell) {
  const text = String(cell ?? '').trim();
  const iso = text.match(/(\d{4})-(\d{1,2})/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, '0')}`;
  const named = text.toLowerCase().match(/([a-z]+)\.?\s+(\d{4})/);
  if (named) {
    const i = MONTHS.findIndex((m) => m.startsWith(named[1].slice(0, 3)));
    if (i >= 0) return `${named[2]}-${String(i + 1).padStart(2, '0')}`;
  }
  return null;
}

// totals: runReport rows with dimension yearMonth and metrics sessions, screenPageViews.
// byCountry: runReport rows with dimensions yearMonth, countryId and metric sessions.
export function summarize(totals, byCountry) {
  const months = new Map();
  for (const row of totals ?? []) {
    const key = toMonthKey(row.dimensionValues[0].value);
    months.set(key, { month: key, sessions: num(row.metricValues[0].value), pageviews: num(row.metricValues[1].value), target: 0 });
  }
  for (const row of byCountry ?? []) {
    const m = months.get(toMonthKey(row.dimensionValues[0].value));
    if (m && TARGET_COUNTRIES.includes(row.dimensionValues[1].value)) m.target += num(row.metricValues[0].value);
  }
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month));
}

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const pct = (part, whole) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : 'n/a');

// throughDate is the last day of data (YYYY-MM-DD). The month that contains it
// is labelled as partial unless that day is the month's last day.
export function monthLabel(month, throughDate) {
  if (!throughDate || throughDate.slice(0, 7) !== month) return month;
  const [y, m, d] = throughDate.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return d === lastDay ? month : `${month} (through ${SHORT[m - 1]} ${d})`;
}

export function toRow(s, throughDate) {
  return `| ${monthLabel(s.month, throughDate)} | ${fmt(s.sessions)} | ${fmt(s.pageviews)} | ${pct(s.target, s.sessions)} | ${JOB_NAME} |`;
}

const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

// Replaces the job's own rows with fresh ones, keeps every hand-entered row
// untouched, and skips a month that already has a hand-entered row.
// Returns the new file text, or throws if the table can't be found.
export function mergeTable(markdown, summaries, throughDate) {
  const lines = markdown.split('\n');
  const start = lines.findIndex((l) => l.trim() === HEADER);
  if (start < 0 || !/^\|[-\s|]+\|$/.test((lines[start + 1] ?? '').trim())) {
    throw new Error('Could not find the traffic table in ops/traffic.md');
  }
  let end = start + 2;
  while (end < lines.length && lines[end].trim().startsWith('|')) end++;

  const rows = [];
  const handMonths = new Set();
  for (const line of lines.slice(start + 2, end)) {
    const c = cells(line);
    if (c[4] === JOB_NAME) continue; // rewritten below
    const key = monthKeyOf(c[0]);
    if (key) handMonths.add(key);
    rows.push({ key: key ?? '', line });
  }
  for (const s of summaries) {
    if (!handMonths.has(s.month)) rows.push({ key: s.month, line: toRow(s, throughDate) });
  }
  rows.sort((a, b) => a.key.localeCompare(b.key));
  return [...lines.slice(0, start + 2), ...rows.map((r) => r.line), ...lines.slice(end)].join('\n');
}

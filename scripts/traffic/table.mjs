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

// ---- Recent days -----------------------------------------------------------
// Month totals hide what happened this week, so the job also writes a section
// between these two markers. Everything between them is the job's own.
export const RECENT_START = '<!-- recent:start (written by the GA4 job, edits are overwritten) -->';
export const RECENT_END = '<!-- recent:end -->';

const addDays = (isoDate, n) => {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const short = (isoDate) => `${SHORT[Number(isoDate.slice(5, 7)) - 1]} ${Number(isoDate.slice(8, 10))}`;
// GA4 "date" is "20261221".
const fromGaDate = (v) => `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`;
const change = (now, before) => {
  if (before === 0) return now === 0 ? 'no change' : 'new';
  const p = Math.round(((now - before) / before) * 100);
  return `${p >= 0 ? '+' : ''}${p}%`;
};
export const SEARCH_CHANNEL = 'Organic Search'; // GA4's name for unpaid search visits

// byDate: rows with dimension date and metrics sessions, screenPageViews.
// byCountry: date, countryId and sessions. byChannel: date,
// sessionDefaultChannelGroup and sessions. byEngine: date, sessionSource and
// sessions, for unpaid search visits only.
export function daily(byDate, byCountry, byChannel, byEngine) {
  const days = new Map();
  const day = (v) => {
    const d = fromGaDate(v);
    if (!days.has(d)) days.set(d, { sessions: 0, pageviews: 0, target: 0, channels: new Map(), engines: new Map() });
    return days.get(d);
  };
  for (const r of byDate ?? []) {
    const d = day(r.dimensionValues[0].value);
    d.sessions += num(r.metricValues[0].value);
    d.pageviews += num(r.metricValues[1].value);
  }
  for (const r of byCountry ?? []) {
    if (TARGET_COUNTRIES.includes(r.dimensionValues[1].value)) day(r.dimensionValues[0].value).target += num(r.metricValues[0].value);
  }
  for (const r of byChannel ?? []) {
    const c = day(r.dimensionValues[0].value).channels;
    const name = r.dimensionValues[1].value;
    c.set(name, (c.get(name) ?? 0) + num(r.metricValues[0].value));
  }
  for (const r of byEngine ?? []) {
    const e = day(r.dimensionValues[0].value).engines;
    const name = r.dimensionValues[1].value;
    e.set(name, (e.get(name) ?? 0) + num(r.metricValues[0].value));
  }
  return days;
}

function sum(days, from, to) {
  const t = { from, to, sessions: 0, pageviews: 0, target: 0, channels: new Map(), engines: new Map() };
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const x = days.get(d);
    if (!x) continue;
    t.sessions += x.sessions;
    t.pageviews += x.pageviews;
    t.target += x.target;
    for (const [k, v] of x.channels) t.channels.set(k, (t.channels.get(k) ?? 0) + v);
    for (const [k, v] of x.engines) t.engines.set(k, (t.engines.get(k) ?? 0) + v);
  }
  return t;
}

export function recentSection(days, throughDate) {
  const now = sum(days, addDays(throughDate, -6), throughDate);
  const before = sum(days, addDays(throughDate, -13), addDays(throughDate, -7));
  const month = sum(days, addDays(throughDate, -27), throughDate);
  const search = (t) => t.channels.get(SEARCH_CHANNEL) ?? 0;
  const bySize = (map) => [...map].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const channels = bySize(month.channels);
  const engines = bySize(month.engines);
  const cell = (v) => String(v).replace(/\|/g, '\\|');
  return [
    RECENT_START,
    '## Last 7 days',
    '',
    `Data through ${short(throughDate)}, ${throughDate.slice(0, 4)}. Google Analytics can take a day or two to finish counting, so the newest days may still rise a little.`,
    '',
    `| Measure | ${short(now.from)} to ${short(now.to)} | ${short(before.from)} to ${short(before.to)} | Change |`,
    '|---|---|---|---|',
    `| Sessions | ${fmt(now.sessions)} | ${fmt(before.sessions)} | ${change(now.sessions, before.sessions)} |`,
    `| Pageviews | ${fmt(now.pageviews)} | ${fmt(before.pageviews)} | ${change(now.pageviews, before.pageviews)} |`,
    `| Sessions from search engines (unpaid) | ${fmt(search(now))} | ${fmt(search(before))} | ${change(search(now), search(before))} |`,
    `| Sessions from US/UK/CA/AU/NZ | ${fmt(now.target)} | ${fmt(before.target)} | ${change(now.target, before.target)} |`,
    '',
    '### By day, last 14 days',
    '',
    '| Day | Sessions | Pageviews | From search engines | From US/UK/CA/AU/NZ |',
    '|---|---|---|---|---|',
    ...Array.from({ length: 14 }, (_, i) => {
      const d = addDays(throughDate, -i);
      const t = sum(days, d, d);
      return `| ${short(d)} | ${fmt(t.sessions)} | ${fmt(t.pageviews)} | ${fmt(search(t))} | ${fmt(t.target)} |`;
    }),
    '',
    '### Where visits came from',
    '',
    "Google Analytics' own channel names. Direct means no source was recorded, which covers typed addresses, some apps and automated visits.",
    '',
    `| Channel | ${short(now.from)} to ${short(now.to)} | ${short(before.from)} to ${short(before.to)} | Last 28 days |`,
    '|---|---|---|---|',
    ...channels.map(([k, v]) => `| ${cell(k)} | ${fmt(now.channels.get(k) ?? 0)} | ${fmt(before.channels.get(k) ?? 0)} | ${fmt(v)} |`),
    ...(engines.length ? [
      '',
      '### Search visits by search engine',
      '',
      'Unpaid search visits only. Bing has been told about changed pages since test T5 went live (`ops/traffic-tests.md`).',
      '',
      `| Search engine | ${short(now.from)} to ${short(now.to)} | ${short(before.from)} to ${short(before.to)} | Last 28 days |`,
      '|---|---|---|---|',
      ...engines.map(([k, v]) => `| ${cell(k)} | ${fmt(now.engines.get(k) ?? 0)} | ${fmt(before.engines.get(k) ?? 0)} | ${fmt(v)} |`),
    ] : []),
    RECENT_END,
  ].join('\n');
}

// Puts the section between its markers, or at the end of the file the first time.
export function mergeRecent(markdown, section) {
  const a = markdown.indexOf(RECENT_START);
  const b = markdown.indexOf(RECENT_END);
  if (a < 0 && b < 0) return `${markdown.replace(/\s+$/, '')}\n\n${section}\n`;
  if (a < 0 || b < a) throw new Error('The recent-days markers in ops/traffic.md are damaged. Delete both and rerun the job.');
  return markdown.slice(0, a) + section + markdown.slice(b + RECENT_END.length);
}

// Pure helpers for the Search Console job: turn Search Analytics rows into the
// tables in ops/search.md. No network access here, so these can be tested on
// their own.

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const NEAR_MISS = { min: 8, max: 20 }; // positions just off page one
export const TOP_N = 25;

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const pct = (part, whole) => (whole > 0 ? `${((part / whole) * 100).toFixed(1)}%` : 'n/a');
const pos = (sum, impressions) => (impressions > 0 ? (sum / impressions).toFixed(1) : 'n/a');
const cell = (text) => String(text).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

export const iso = (d) => d.toISOString().slice(0, 10);
export const addDays = (isoDate, n) => {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};
const short = (isoDate) => `${SHORT[Number(isoDate.slice(5, 7)) - 1]} ${Number(isoDate.slice(8, 10))}`;

// Adds up rows into clicks, impressions and an impression-weighted position sum.
export function total(rows) {
  const t = { clicks: 0, impressions: 0, posSum: 0 };
  for (const r of rows ?? []) {
    t.clicks += r.clicks ?? 0;
    t.impressions += r.impressions ?? 0;
    t.posSum += (r.position ?? 0) * (r.impressions ?? 0);
  }
  return t;
}

// dateRows: rows with dimension "date" (keys[0] is YYYY-MM-DD).
export function byMonth(dateRows) {
  const months = new Map();
  for (const r of dateRows ?? []) {
    const key = r.keys[0].slice(0, 7);
    if (!months.has(key)) months.set(key, []);
    months.get(key).push(r);
  }
  return [...months.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, rows]) => ({ month, ...total(rows) }));
}

// The last 28 days of data and the 28 days before, from date rows.
export function windows(dateRows, throughDate) {
  const start = addDays(throughDate, -27);
  const prevStart = addDays(throughDate, -55);
  const inRange = (a, b) => (dateRows ?? []).filter((r) => r.keys[0] >= a && r.keys[0] <= b);
  return {
    current: { from: start, to: throughDate, ...total(inRange(start, throughDate)) },
    previous: { from: prevStart, to: addDays(start, -1), ...total(inRange(prevStart, addDays(start, -1))) },
  };
}

// Two windows of the same length side by side: the last days days of data
// and the same number before them.
export function lastDays(dateRows, throughDate, days = 7) {
  const from = addDays(throughDate, 1 - days);
  const prevFrom = addDays(throughDate, 1 - 2 * days);
  const inRange = (a, b) => (dateRows ?? []).filter((r) => r.keys[0] >= a && r.keys[0] <= b);
  return {
    current: { from, to: throughDate, ...total(inRange(from, throughDate)) },
    previous: { from: prevFrom, to: addDays(from, -1), ...total(inRange(prevFrom, addDays(from, -1))) },
  };
}

// Queries just off page one, most seen first: the cheapest wins.
export function nearMisses(queryRows, limit = TOP_N) {
  return (queryRows ?? [])
    .filter((r) => r.position >= NEAR_MISS.min && r.position <= NEAR_MISS.max)
    .sort((a, b) => b.impressions - a.impressions || a.position - b.position)
    .slice(0, limit);
}

export function pathOf(url) {
  try {
    const u = new URL(url);
    return u.pathname + u.search;
  } catch {
    return url;
  }
}

const monthLabel = (month, throughDate) => {
  if (throughDate.slice(0, 7) !== month) return month;
  const [y, m, d] = throughDate.split('-').map(Number);
  return d === new Date(Date.UTC(y, m, 0)).getUTCDate() ? month : `${month} (through ${short(throughDate)})`;
};

const rowTable = (rows, label, keyFn) => {
  if (!rows.length) return '_None yet._';
  return [
    `| ${label} | Clicks | Impressions | CTR | Avg position |`,
    '|---|---|---|---|---|',
    ...rows.map((r) => `| ${cell(keyFn(r))} | ${fmt(r.clicks)} | ${fmt(r.impressions)} | ${pct(r.clicks, r.impressions)} | ${r.position.toFixed(1)} |`),
  ].join('\n');
};

const change = (now, before) => {
  if (before === 0) return now === 0 ? 'no change' : 'new';
  const p = Math.round(((now - before) / before) * 100);
  return `${p >= 0 ? '+' : ''}${p}%`;
};

const top = (rows) => [...(rows ?? [])].sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions).slice(0, TOP_N);

// Builds the whole of ops/search.md.
export function render({ site, throughDate, dateRows, queryRows, pageRows, generated }) {
  const w = windows(dateRows, throughDate);
  const c = w.current;
  const p = w.previous;
  const months = byMonth(dateRows);
  const wk = lastDays(dateRows, throughDate);
  const byDate = new Map((dateRows ?? []).map((r) => [r.keys[0], r]));
  const firstDay = [...byDate.keys()].sort()[0];
  const days = Array.from({ length: 14 }, (_, i) => addDays(throughDate, -i)).filter((d) => firstDay && d >= firstDay);
  // A window that starts before Google's first day of data isn't a full week,
  // so its totals can't be compared with a later one.
  const partial = firstDay && firstDay > wk.previous.from;
  return `# Search watch

Written by the daily "Search data from Google Search Console" job (\`.github/workflows/search.yml\`). The job rewrites this whole file each run, so don't edit it by hand. Monitor reads it for the Monday report; Writer and Builder read the near misses to pick what to improve.

Property: \`${site}\`. Data through ${short(throughDate)}, ${throughDate.slice(0, 4)} (Search Console runs about three days behind). Generated ${generated}.

Clicks are visits from Google Search. Impressions are times a grassfed.food page appeared in results. Position is the average rank, weighted by impressions (1 is the top result; page one is roughly 1 to 10).

## Last 28 days

| Measure | ${short(c.from)} to ${short(c.to)} | ${short(p.from)} to ${short(p.to)} | Change |
|---|---|---|---|
| Clicks | ${fmt(c.clicks)} | ${fmt(p.clicks)} | ${change(c.clicks, p.clicks)} |
| Impressions | ${fmt(c.impressions)} | ${fmt(p.impressions)} | ${change(c.impressions, p.impressions)} |
| CTR | ${pct(c.clicks, c.impressions)} | ${pct(p.clicks, p.impressions)} | |
| Avg position | ${pos(c.posSum, c.impressions)} | ${pos(p.posSum, p.impressions)} | |

## Last 7 days

| Measure | ${short(wk.current.from)} to ${short(wk.current.to)} | ${short(wk.previous.from)} to ${short(wk.previous.to)} | Change |
|---|---|---|---|
| Clicks | ${fmt(wk.current.clicks)} | ${fmt(wk.previous.clicks)} | ${partial ? 'not comparable' : change(wk.current.clicks, wk.previous.clicks)} |
| Impressions | ${fmt(wk.current.impressions)} | ${fmt(wk.previous.impressions)} | ${partial ? 'not comparable' : change(wk.current.impressions, wk.previous.impressions)} |
| CTR | ${pct(wk.current.clicks, wk.current.impressions)} | ${pct(wk.previous.clicks, wk.previous.impressions)} | |
| Avg position | ${pos(wk.current.posSum, wk.current.impressions)} | ${pos(wk.previous.posSum, wk.previous.impressions)} | |
${partial ? `\nGoogle's data for this property starts ${short(firstDay)}, so these two weeks can't be compared yet.\n` : ''}
## By day, last 14 days

${days.length ? ['| Day | Clicks | Impressions | CTR | Avg position |', '|---|---|---|---|---|', ...days.map((d) => { const t = total(byDate.has(d) ? [byDate.get(d)] : []); return `| ${short(d)} | ${fmt(t.clicks)} | ${fmt(t.impressions)} | ${pct(t.clicks, t.impressions)} | ${pos(t.posSum, t.impressions)} |`; })].join('\n') : '_None yet._'}

## By month

${months.length ? ['| Month | Clicks | Impressions | CTR | Avg position |', '|---|---|---|---|---|', ...months.map((m) => `| ${monthLabel(m.month, throughDate)} | ${fmt(m.clicks)} | ${fmt(m.impressions)} | ${pct(m.clicks, m.impressions)} | ${pos(m.posSum, m.impressions)} |`)].join('\n') : '_None yet._'}

## Top pages, last 28 days

${rowTable(top(pageRows), 'Page', (r) => pathOf(r.keys[0]))}

## Top searches, last 28 days

Google leaves out rare searches to protect privacy, so these add up to less than the totals above.

${rowTable(top(queryRows), 'Search', (r) => r.keys[0])}

## Near misses, last 28 days

Searches where grassfed.food averages position ${NEAR_MISS.min} to ${NEAR_MISS.max}, most seen first. A better page for one of these can move it onto page one.

${rowTable(nearMisses(queryRows), 'Search', (r) => r.keys[0])}
`;
}

// Pure helpers for the farm clicks report: match Google Analytics outbound
// clicks to the farm whose website or ordering page was opened, and write the
// tables in ops/farm-clicks.md. No network access here, so these can be tested
// on their own.

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const TOP_N = 10;

const num = (v) => Number(v ?? 0) || 0;
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const cell = (text) => String(text).replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

export const iso = (d) => d.toISOString().slice(0, 10);
export const addDays = (isoDate, n) => {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};
const short = (isoDate) => `${SHORT[Number(isoDate.slice(5, 7)) - 1]} ${Number(isoDate.slice(8, 10))}, ${isoDate.slice(0, 4)}`;
// GA4 "date" is "20261221".
const fromGaDate = (v) => `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`;

// Splits a link into a host without "www." and a path without a trailing
// slash, query or fragment, so the same page matches however it was written.
export function normalizeUrl(raw) {
  let u;
  try {
    u = new URL(String(raw).trim());
  } catch {
    try {
      u = new URL(`https://${String(raw).trim()}`);
    } catch {
      return null;
    }
  }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  if (!host.includes('.')) return null;
  let path = u.pathname.replace(/\/+$/, '').toLowerCase();
  try { path = decodeURI(path); } catch { /* keep as is */ }
  return { host, path };
}

// farms: listings with slug, farm_name, state, website, ordering_url.
// Returns a function that maps a clicked URL to a farm slug, or null.
export function buildMatcher(farms) {
  const byHost = new Map(); // host -> [{ path, slug }]
  for (const f of farms) {
    for (const link of [f.website, f.ordering_url]) {
      if (!link) continue;
      const n = normalizeUrl(link);
      if (!n) continue;
      if (!byHost.has(n.host)) byHost.set(n.host, []);
      const list = byHost.get(n.host);
      if (!list.some((e) => e.path === n.path && e.slug === f.slug)) list.push({ path: n.path, slug: f.slug });
    }
  }
  for (const list of byHost.values()) list.sort((a, b) => b.path.length - a.path.length);
  return (raw) => {
    const n = normalizeUrl(raw);
    if (!n) return null;
    const list = byHost.get(n.host);
    if (!list) return null;
    // The longest listed link that this click starts with, at a path boundary.
    const hit = list.find((e) => n.path === e.path || n.path.startsWith(`${e.path}/`));
    if (hit) return hit.slug;
    // Otherwise the host alone, when only one farm uses it (a deeper page on its own site).
    const slugs = new Set(list.map((e) => e.slug));
    return slugs.size === 1 ? list[0].slug : null;
  };
}

// rows: runReport rows with dimensions date, linkUrl and metric eventCount,
// for outbound "click" events. Returns per-farm counts for three windows that
// end on throughDate, plus clicks to outside sites that are not a farm.
export function countClicks(rows, match, throughDate) {
  const week = addDays(throughDate, -6);
  const month = addDays(throughDate, -27);
  const farms = new Map();
  const other = { week: 0, month: 0, all: 0 };
  const otherHosts = new Map(); // outside sites that are not a farm
  const months = new Map(); // "2026-12" -> clicks to farm sites
  const totals = { week: 0, month: 0, all: 0 };
  let first = null;
  for (const r of rows ?? []) {
    const date = fromGaDate(r.dimensionValues[0].value);
    if (date > throughDate) continue;
    const count = num(r.metricValues[0].value);
    if (!count) continue;
    const slug = match(r.dimensionValues[1].value);
    const bucket = slug ? (farms.get(slug) ?? farms.set(slug, { slug, week: 0, month: 0, all: 0 }).get(slug)) : other;
    const add = (b) => {
      b.all += count;
      if (date >= month) b.month += count;
      if (date >= week) b.week += count;
    };
    add(bucket);
    if (!slug) {
      const host = normalizeUrl(r.dimensionValues[1].value)?.host ?? '(no address)';
      otherHosts.set(host, (otherHosts.get(host) ?? 0) + count);
    }
    if (slug) {
      add(totals);
      months.set(date.slice(0, 7), (months.get(date.slice(0, 7)) ?? 0) + count);
      if (!first || date < first) first = date;
    }
  }
  const ranked = [...farms.values()].sort((a, b) => b.all - a.all || b.month - a.month || b.week - a.week || a.slug.localeCompare(b.slug));
  return { ranked, totals, other, otherHosts, months, first, week, month };
}

// Names, states and pages for the table, from the farm listings.
export function describe(ranked, farms) {
  const info = new Map(farms.map((f) => [f.slug, f]));
  return ranked.map((r) => {
    const f = info.get(r.slug);
    return { ...r, name: f?.farm_name ?? r.slug, state: f?.state ?? '', published: f?.listing_status === 'published' };
  });
}

const farmCell = (r) => (r.published ? `[${cell(r.name)}](https://grassfed.food/farm/${r.slug}/)` : `${cell(r.name)} (no longer listed)`);
const row = (r, i) => `| ${i + 1} | ${farmCell(r)} | ${r.state} | ${fmt(r.week)} | ${fmt(r.month)} | ${fmt(r.all)} |`;
const HEAD = '| Rank | Farm | State | Last 7 days | Last 28 days | All time |\n|---|---|---|---|---|---|';

// Writes the whole of ops/farm-clicks.md.
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthName = (key, throughDate) => {
  const name = `${MONTH_NAMES[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
  return key === throughDate.slice(0, 7) ? `${name} (through ${short(throughDate).replace(/, \d{4}$/, '')})` : name;
};

export function render({ ranked, totals, other, otherHosts = new Map(), months = new Map(), first, week, month }, throughDate) {
  const lines = [
    '# Clicks to farm websites',
    '',
    'How many times visitors clicked through from grassfed.food to a farm\'s own website or ordering page. Rewritten every morning by the "Traffic from Google Analytics" job (`.github/workflows/traffic.yml`); edits here are overwritten.',
    '',
    'A click is one press of a link that leaves grassfed.food for a farm\'s site, counted by Google Analytics\' outbound click tracking and matched to the farm by the link\'s address. It counts clicks, not people or sales: one visitor who clicks twice counts twice, and the site can\'t see what happens on the farm\'s site. Visitors who block Google Analytics are not counted.',
    '',
  ];
  if (!ranked.length) {
    lines.push(`No clicks to farm websites recorded through ${short(throughDate)}.`, '');
    if (other.all) lines.push(`Clicks to other outside sites: ${fmt(other.all)} all time.`, '');
    return `${lines.join('\n')}\n`.replace(/\n+$/, '\n');
  }
  lines.push(
    `Last 7 days: ${short(week)} to ${short(throughDate)}. Last 28 days: ${short(month)} to ${short(throughDate)}. All time: from the first recorded click on ${short(first)}.`,
    '',
    '## Totals',
    '',
    '| | Last 7 days | Last 28 days | All time |',
    '|---|---|---|---|',
    `| Clicks to farm sites | ${fmt(totals.week)} | ${fmt(totals.month)} | ${fmt(totals.all)} |`,
    `| Farms clicked | ${fmt(ranked.filter((r) => r.week).length)} | ${fmt(ranked.filter((r) => r.month).length)} | ${fmt(ranked.length)} |`,
    `| Clicks to other outside sites | ${fmt(other.week)} | ${fmt(other.month)} | ${fmt(other.all)} |`,
    '',
    '### By month',
    '',
    '| Month | Clicks to farm sites |',
    '|---|---|',
    ...[...months].sort((a, b) => b[0].localeCompare(a[0])).map(([key, n]) => `| ${monthName(key, throughDate)} | ${fmt(n)} |`),
    '',
    `## Top ${TOP_N} farms`,
    '',
    'Ranked by all-time clicks, then the last 28 days.',
    '',
    HEAD,
    ...ranked.slice(0, TOP_N).map(row),
    '',
  );
  if (ranked.length > TOP_N) {
    lines.push('## All farms with clicks', '', HEAD, ...ranked.map(row), '');
  }
  const hosts = [...otherHosts].filter(([h]) => h !== '(no address)').sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, TOP_N);
  if (hosts.length) {
    lines.push(
      '## Other outside sites',
      '',
      `The ${TOP_N} most clicked sites that are not a listed farm (brands, certifiers, sources), all time.`,
      '',
      '| Site | Clicks |',
      '|---|---|',
      ...hosts.map(([h, n]) => `| ${cell(h)} | ${fmt(n)} |`),
      '',
    );
  }
  return `${lines.join('\n').replace(/\n+$/, '')}\n`;
}

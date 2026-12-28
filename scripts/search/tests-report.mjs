// Adds up Search Console rows for each group in src/data/tests.mjs and writes
// the scoreboard, ops/traffic-tests-results.md. No network access here.
import { total, addDays, pathOf } from './report.mjs';

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const short = (d) => `${SHORT[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8, 10))}`;
const long = (d) => `${short(d)}, ${d.slice(0, 4)}`;
const dayCount = (from, to) => Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1);
const fmt = (n) => Math.round(n).toLocaleString('en-US');

// Below this many clicks a group's click rate swings too much to compare.
export const MIN_CLICKS = 25;
export const MIN_IMPRESSIONS = 100; // below this an average position is noise
export const MIN_DAYS = 21;

// rows: Search Analytics rows with dimensions date and page.
export function groupTotals(rows, group, from, to) {
  const mine = (rows ?? []).filter((r) => r.keys[0] >= from && r.keys[0] <= to && group.match(pathOf(r.keys[1])));
  const t = total(mine);
  const days = dayCount(from, to);
  return {
    ...t,
    days,
    pages: new Set(mine.map((r) => r.keys[1])).size,
    perDay: days ? t.impressions / days : 0,
    ctr: t.impressions ? t.clicks / t.impressions : null,
    position: t.impressions ? t.posSum / t.impressions : null,
  };
}

// How far apart two click rates are, in standard errors. 1.64 or more is about
// a 5% chance of a gap this size in that direction by luck alone.
export function ctrGap(a, b) {
  if (!a.impressions || !b.impressions) return null;
  const p = (a.clicks + b.clicks) / (a.impressions + b.impressions);
  const se = Math.sqrt(p * (1 - p) * (1 / a.impressions + 1 / b.impressions));
  return se ? (a.ctr - b.ctr) / se : null;
}

function reading(test, results, through) {
  if (through < test.start) return `Not started: Google's data reaches ${short(through)} and the change went live on ${short(test.start)}.`;
  const days = dayCount(test.start, through);
  const changed = results.filter((r) => r.group.role === 'changed');
  const control = results.find((r) => r.group.role === 'comparison');
  const early = days < MIN_DAYS ? `Too early: ${days} of at least ${MIN_DAYS} days.` : '';
  if (test.compare === 'ctr') {
    const [c] = changed;
    if (early) return early;
    if (c.after.clicks + control.after.clicks < MIN_CLICKS * 2) return `Too few clicks to judge: ${fmt(c.after.clicks)} against ${fmt(control.after.clicks)}, and each group needs about ${MIN_CLICKS}.`;
    const z = ctrGap(c.after, control.after);
    if (z >= 1.64) return `The new version gets a higher click rate, by more than luck would explain (${z.toFixed(1)} standard errors).`;
    if (z <= -1.64) return `The new version gets a lower click rate, by more than luck would explain (${z.toFixed(1)} standard errors).`;
    return `No clear difference in click rate yet (${z.toFixed(1)} standard errors apart; 1.64 is the bar).`;
  }
  if (early) return early;
  return changed.map(({ group, before, after }) => {
    if (after.impressions < MIN_IMPRESSIONS) return `${group.name}: too few impressions to judge (${fmt(after.impressions)} of ${MIN_IMPRESSIONS}).`;
    const from = before.position == null ? 'no earlier data' : before.position.toFixed(1);
    return `${group.name}: average position ${from} before, ${after.position.toFixed(1)} after${before.impressions < MIN_IMPRESSIONS ? ` (the earlier figure rests on only ${fmt(before.impressions)} impressions)` : ''}.`;
  }).join(' ');
}

const cells = (t) => (t.days
  ? `${fmt(t.clicks)} | ${fmt(t.impressions)} | ${t.perDay.toFixed(1)} | ${t.ctr == null ? 'n/a' : `${(t.ctr * 100).toFixed(1)}%`} | ${t.position == null ? 'n/a' : t.position.toFixed(1)}`
  : 'n/a | n/a | n/a | n/a | n/a');

export function renderTests({ tests, rows, throughDate, generated }) {
  const first = (rows ?? []).map((r) => r.keys[0]).sort()[0];
  const out = [
    '# Traffic test results',
    '',
    `Written every morning by the "Search data from Google Search Console" job, so edits here are overwritten. What each test changes, why, and what counts as success is in \`ops/traffic-tests.md\`. The groups come from \`src/data/tests.mjs\`.`,
    '',
    `Google data ${first ? `from ${long(first)} ` : ''}through ${long(throughDate)}. Generated ${generated}.`,
    '',
    'Clicks are visits from Google Search. "Per day" is impressions per day, so periods of different length can be compared. Position is the average rank (1 is the top result).',
    '',
  ];
  for (const t of tests) {
    const beforeTo = addDays(t.start, -1) < throughDate ? addDays(t.start, -1) : throughDate;
    const results = t.groups.map((group) => ({
      group,
      before: groupTotals(rows, group, first ?? t.start, beforeTo),
      after: groupTotals(rows, group, t.start, throughDate),
    }));
    out.push(
      `## ${t.id}: ${t.name}`,
      '',
      `Live since ${long(t.start)}. Decide from ${long(t.judge)}.`,
      '',
      `**Reading:** ${reading(t, results, throughDate)}`,
      '',
      '| Group | Period | Pages shown in Google | Clicks | Impressions | Per day | CTR | Avg position |',
      '|---|---|---|---|---|---|---|---|',
      ...results.flatMap(({ group, before, after }) => [
        `| ${group.name} | Before | ${fmt(before.pages)} | ${cells(before)} |`,
        `| ${group.name} | After | ${fmt(after.pages)} | ${cells(after)} |`,
      ]),
      '',
    );
  }
  return out.join('\n');
}

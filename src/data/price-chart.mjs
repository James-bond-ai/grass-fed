// The line chart of monthly average prices, as plain HTML. The page builds the
// first one; the browser builds the rest with the same code when a reader picks
// another product. It draws only the months it is given and fills nothing in.
const W = 560;
const H = 270;
const PAD = { top: 18, right: 76, bottom: 34, left: 66 };
export const MIN_MONTHS = 2; // one point isn't a line

const index = (m) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1;
const short = (i, year) => `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i % 12]}${year ? ` ${Math.floor(i / 12)}` : ''}`;
const share = (product) => product.endsWith('-cow');
// Whole shares to the nearest $10, as everywhere on the site; the rest to the cent.
export const money = (product, n) => (share(product) ? `$${(Math.round(n / 10) * 10).toLocaleString('en-US')}` : `$${n.toFixed(2)}`);

// Round steps for the price axis, three to five of them.
export function ticks(lo, hi) {
  if (hi - lo < hi * 0.01) return ticks(lo * 0.95, hi * 1.05 || 1);
  const span = hi - lo;
  const size = 10 ** Math.floor(Math.log10(span / 3));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * size).find((s) => span / s <= 4) ?? size * 10;
  const out = [];
  for (let v = Math.floor(lo / step) * step; v < hi + step * 0.999; v += step) out.push(Math.round(v * 1000) / 1000);
  return out;
}

export function geometry(points) {
  const y = ticks(Math.min(...points.map((p) => p.low)), Math.max(...points.map((p) => p.high)));
  const first = index(points[0].month);
  const last = index(points.at(-1).month);
  const px = (m) => PAD.left + ((index(m) - first) / Math.max(1, last - first)) * (W - PAD.left - PAD.right);
  const py = (v) => H - PAD.bottom - ((v - y[0]) / (y.at(-1) - y[0])) * (H - PAD.top - PAD.bottom);
  return { y, first, last, px, py };
}

// Months that weren't read leave a gap in the line.
export const runs = (points) => points.reduce((out, p) => {
  const run = out.at(-1);
  if (run && index(p.month) === index(run.at(-1).month) + 1) run.push(p); else out.push([p]);
  return out;
}, []);

const n = (v) => Math.round(v * 10) / 10;
export const readout = ({ product, unit }, p) => `<strong>${p.name}: ${money(product, p.average)}</strong>${unit ? ` ${unit}` : ''}, from ${p.farms} farms. The middle half charged ${money(product, p.low)} to ${money(product, p.high)}.`;

// s: { product, label, unit, points: [{ month, name, farms, average, low, high }] }
export function chartHtml(s) {
  const { points, product, label, unit } = s;
  if (points.length < MIN_MONTHS) return '';
  const g = geometry(points);
  const end = points.at(-1);
  const tick = (v) => (share(product) || g.y.every((t) => Number.isInteger(t)) ? `$${v.toLocaleString('en-US')}` : `$${v.toFixed(2)}`);
  const every = Math.ceil((g.last - g.first + 1) / 6);
  const months = [];
  for (let i = g.first; i <= g.last; i += every) months.push(i);
  const grid = g.y.map((v) => `<line class="ph-grid" x1="${PAD.left}" x2="${W - PAD.right}" y1="${n(g.py(v))}" y2="${n(g.py(v))}"/><text class="ph-text" x="${PAD.left - 10}" y="${n(g.py(v) + 4.5)}" text-anchor="end">${tick(v)}</text>`).join('');
  const names = months.map((i, k) => `<text class="ph-text" x="${n(PAD.left + ((i - g.first) / Math.max(1, g.last - g.first)) * (W - PAD.left - PAD.right))}" y="${H - 10}" text-anchor="middle">${short(i, k === 0 || i % 12 < every)}</text>`).join('');
  const lines = runs(points).filter((r) => r.length > 1).map((r) => {
    const top = r.map((p) => `${n(g.px(p.month))},${n(g.py(p.high))}`);
    const low = r.map((p) => `${n(g.px(p.month))},${n(g.py(p.low))}`).reverse();
    return `<polygon class="ph-band" points="${[...top, ...low].join(' ')}"/><polyline class="ph-line" points="${r.map((p) => `${n(g.px(p.month))},${n(g.py(p.average))}`).join(' ')}"/>`;
  }).join('');
  const dots = points.map((p) => `<circle class="ph-dot" cx="${n(g.px(p.month))}" cy="${n(g.py(p.average))}" r="4.5"/>`).join('');
  const rows = [...points].reverse().map((p) => `<tr><th scope="row">${p.name}</th><td>${money(product, p.average)}</td><td>${money(product, p.low)} to ${money(product, p.high)}</td><td>${p.farms}</td></tr>`).join('');
  return `<p class="ph-read" aria-live="polite">${readout(s, end)}</p>`
    + `<svg class="ph-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart. ${label}, average price${unit ? ` ${unit}` : ''}: ${money(product, points[0].average)} in ${points[0].name}, ${money(product, end.average)} in ${end.name}.">${grid}${names}${lines}<line class="ph-mark" y1="${PAD.top}" y2="${H - PAD.bottom}" x1="0" x2="0" visibility="hidden"/>${dots}<text class="ph-end" x="${n(g.px(end.month) + 10)}" y="${n(g.py(end.average) + 5)}">${money(product, end.average)}</text></svg>`
    + `<p class="ph-key"><span class="ph-k-line"></span> Average <span class="ph-k-band"></span> Middle half of farms</p>`
    + `<details class="ph-table"><summary>See the numbers</summary><table><caption class="visually-hidden">${label}: average price by month</caption><thead><tr><th scope="col">Month</th><th scope="col">Average</th><th scope="col">Middle half of farms</th><th scope="col">Farms</th></tr></thead><tbody>${rows}</tbody></table></details>`;
}
// The point nearest to a spot on the chart, given as a share of its width.
export function nearest(points, at) {
  const g = geometry(points);
  return points.reduce((best, p) => (Math.abs(g.px(p.month) / W - at) < Math.abs(g.px(best.month) / W - at) ? p : best));
}
export const markX = (points, p) => geometry(points).px(p.month);

// Prints the title, description and visible text of built pages, so a pull
// request's log shows what a visitor and Google would read. Run after a build:
//   node scripts/audit/show.mjs dist /bulk-beef/florida/ /farm/bartl-farms/
import fs from 'node:fs';
import path from 'node:path';

const [dist = 'dist', ...pages] = process.argv.slice(2);
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

for (const p of pages) {
  const file = path.join(dist, p, 'index.html');
  if (!fs.existsSync(file)) {
    console.log(`\n==== ${p}: not built`);
    continue;
  }
  const html = fs.readFileSync(file, 'utf8');
  const main = html.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? '';
  const text = decode(main
    .replace(/<(script|style|svg|select)\b[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/(p|h[1-6]|li|tr|dt|dd|div|td|th|caption)>/gi, '\n')
    .replace(/<[^>]+>/g, ''))
    .split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
  console.log(`\n==== ${p} (${Math.round(html.length / 1024)} KB)`);
  console.log(`title: ${decode(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '')}`);
  console.log(`description: ${decode(html.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"/i)?.[1] ?? '')}`);
  console.log(text.slice(0, 40000));
}

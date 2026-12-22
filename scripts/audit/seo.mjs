// Search engine audit of the built site. Run after `npm run build`:
//   node scripts/audit/seo.mjs [dist] [--json]
//
// Reads every HTML page in dist and the sitemap, and checks what Google reads:
// title, meta description, canonical, robots, one h1, structured data,
// internal links that point nowhere, pages no other page links to, and page
// weight. Prints a summary and exits 1 if any page has an error, so it can
// run in CI. Warnings never fail the run.
import fs from 'node:fs';
import path from 'node:path';

const SITE = 'https://grassfed.food';
const dist = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'dist';
const asJson = process.argv.includes('--json');

const TITLE = { min: 20, max: 65 }; // full <title>, including " | grassfed.food"
const DESC = { min: 70, max: 165 };

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : e.name.endsWith('.html') ? [p] : [];
  });
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const attr = (tag, name) => decode(tag.match(new RegExp(`${name}="([^"]*)"`, 'i'))?.[1] ?? '');
const metaContent = (html, key, val) => {
  const tag = html.match(new RegExp(`<meta[^>]*${key}="${val}"[^>]*>`, 'i'))?.[0];
  return tag ? attr(tag, 'content') : null;
};

export function auditPage(urlPath, html) {
  const errors = [];
  const warnings = [];
  const title = decode(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? '');
  const description = metaContent(html, 'name', 'description');
  const robots = metaContent(html, 'name', 'robots') ?? '';
  const noindex = /noindex/i.test(robots);
  const canonicalTag = html.match(/<link[^>]*rel="canonical"[^>]*>/i)?.[0];
  const canonical = canonicalTag ? attr(canonicalTag, 'href') : null;
  const h1s = (html.match(/<h1[\s>]/gi) ?? []).length;
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const types = [];
  for (const raw of ld) {
    try {
      const obj = JSON.parse(raw);
      const collect = (o) => {
        if (Array.isArray(o)) return o.forEach(collect);
        if (o && typeof o === 'object') {
          if (o['@type']) types.push(...[].concat(o['@type']));
          if (o['@graph']) collect(o['@graph']);
        }
      };
      collect(obj);
    } catch {
      errors.push('structured data is not valid JSON');
    }
  }
  const links = [...html.matchAll(/<a\b[^>]*href="([^"#?]*)[^"]*"/gi)].map((m) => decode(m[1]));

  if (!title) errors.push('no <title>');
  else if (title.length > TITLE.max) warnings.push(`title is ${title.length} characters (Google shows about ${TITLE.max})`);
  else if (title.length < TITLE.min) warnings.push(`title is only ${title.length} characters`);
  if (!description) errors.push('no meta description');
  else if (description.length > DESC.max) warnings.push(`description is ${description.length} characters (Google shows about ${DESC.max})`);
  else if (description.length < DESC.min) warnings.push(`description is only ${description.length} characters`);
  if (!canonical) errors.push('no canonical link');
  else if (canonical !== `${SITE}${urlPath}`) warnings.push(`canonical points elsewhere: ${canonical}`);
  if (!noindex && h1s !== 1) warnings.push(`${h1s} h1 headings (expected 1)`);

  return { path: urlPath, title, description, canonical, noindex, h1s, types, links, bytes: Buffer.byteLength(html), errors, warnings };
}

// Which structured data each kind of page should carry.
export function expectedTypes(urlPath) {
  if (urlPath === '/') return ['WebSite', 'Organization'];
  // A farm without a public street address is described as an Organization.
  if (/^\/farm\/[^/]+\/$/.test(urlPath)) return ['LocalBusiness or Organization', 'BreadcrumbList'];
  if (/^\/(farms|dairy|bulk-beef|near)\/[^/]+\/$/.test(urlPath)) return ['ItemList', 'BreadcrumbList'];
  if (/^\/guides\/.+\/$/.test(urlPath)) return ['Article', 'BreadcrumbList'];
  if (/^\/certifications\/[^/]+\/$/.test(urlPath)) return ['BreadcrumbList'];
  return [];
}

const LOCAL_BUSINESS = ['LocalBusiness', 'Store', 'FoodEstablishment', 'Farm', 'GroceryStore'];
const hasType = (types, want) => (want === 'LocalBusiness or Organization' ? types.some((t) => [...LOCAL_BUSINESS, 'Organization'].includes(t)) : types.includes(want));

export function audit(distDir) {
  const files = walk(distDir);
  const pages = files.map((f) => {
    const rel = '/' + path.relative(distDir, f).replace(/\\/g, '/').replace(/index\.html$/, '');
    return auditPage(rel, fs.readFileSync(f, 'utf8'));
  });
  const byPath = new Map(pages.map((p) => [p.path, p]));
  const isRedirect = (p) => /http-equiv="refresh"/i.test(fs.readFileSync(path.join(distDir, p.path, 'index.html'), 'utf8'));

  // Sitemap
  const sitemapUrls = new Set();
  for (const f of fs.readdirSync(distDir).filter((n) => /^sitemap-\d+\.xml$/.test(n))) {
    for (const m of fs.readFileSync(path.join(distDir, f), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) sitemapUrls.add(m[1].replace(SITE, ''));
  }

  const inbound = new Map();
  const broken = [];
  for (const p of pages) {
    for (const href of p.links) {
      if (!href.startsWith('/') || href.startsWith('//')) continue;
      if (/\.(json|png|svg|xml|txt|webp|jpg|pdf)$/.test(href)) continue;
      const target = href.endsWith('/') ? href : `${href}/`;
      if (!byPath.has(target)) broken.push({ from: p.path, to: href });
      else if (target !== p.path) inbound.set(target, (inbound.get(target) ?? 0) + 1);
    }
  }

  for (const p of pages) {
    if (p.path === '/404.html' || p.path.endsWith('.html')) continue;
    if (isRedirect(p)) {
      p.redirect = true;
      continue;
    }
    if (!p.noindex) {
      if (!sitemapUrls.has(p.path)) p.warnings.push('indexable but not in the sitemap');
      for (const t of expectedTypes(p.path)) if (!hasType(p.types, t)) p.warnings.push(`no ${t} structured data`);
      if (p.path !== '/' && !inbound.get(p.path)) p.warnings.push('no other page links here');
    } else if (sitemapUrls.has(p.path)) {
      p.errors.push('noindex but listed in the sitemap');
    }
    if (p.bytes > 300_000) p.warnings.push(`HTML is ${Math.round(p.bytes / 1024)} KB`);
  }
  for (const b of broken) byPath.get(b.from)?.errors.push(`links to a missing page: ${b.to}`);

  const live = pages.filter((p) => !p.redirect && !p.path.endsWith('.html'));
  const indexable = live.filter((p) => !p.noindex);
  const dupes = (key) => {
    const seen = new Map();
    for (const p of indexable) if (p[key]) seen.set(p[key], [...(seen.get(p[key]) ?? []), p.path]);
    return [...seen.entries()].filter(([, v]) => v.length > 1).map(([value, paths]) => ({ value, paths }));
  };
  return {
    pages: live,
    indexable: indexable.length,
    noindex: live.length - indexable.length,
    sitemap: sitemapUrls.size,
    duplicateTitles: dupes('title'),
    duplicateDescriptions: dupes('description'),
    errors: live.reduce((n, p) => n + p.errors.length, 0),
  };
}

function summarize(r) {
  const tally = new Map();
  for (const p of r.pages) for (const w of [...p.errors, ...p.warnings]) {
    const kind = w.replace(/\d+/g, 'N').replace(/: .*$/, '');
    tally.set(kind, [...(tally.get(kind) ?? []), p.path]);
  }
  const lines = [
    `${r.pages.length} pages: ${r.indexable} indexable, ${r.noindex} noindex. Sitemap lists ${r.sitemap}.`,
    `${r.errors} errors. ${r.duplicateTitles.length} duplicate titles, ${r.duplicateDescriptions.length} duplicate descriptions.`,
    '',
    ...[...tally.entries()].sort((a, b) => b[1].length - a[1].length).map(([k, paths]) => `${String(paths.length).padStart(5)}  ${k}   e.g. ${paths.slice(0, 3).join(', ')}`),
  ];
  for (const d of r.duplicateTitles.slice(0, 10)) lines.push(`dup title: "${d.value}" on ${d.paths.join(', ')}`);
  for (const d of r.duplicateDescriptions.slice(0, 10)) lines.push(`dup description on ${d.paths.join(', ')}`);
  return lines.join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = audit(dist);
  console.log(asJson ? JSON.stringify(r, null, 2) : summarize(r));
  process.exit(r.errors ? 1 : 0);
}

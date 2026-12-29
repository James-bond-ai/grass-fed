// Tells Bing which pages changed, right after each deploy, through IndexNow
// (https://www.indexnow.org/documentation). Free, no account. Only public page
// addresses are sent. Run by .github/workflows/deploy.yml:
//
//   node scripts/indexnow/indexnow.mjs record dist new.json
//     After a build: one short fingerprint of the words on every page in the
//     sitemap (title, description and main text, so a menu or footer edit
//     doesn't count as a change to every page).
//   node scripts/indexnow/indexnow.mjs send new.json sent.json [--dry-run]
//     Compares with the record kept from the last accepted notice and sends the
//     pages that are new, changed or gone. sent.json is replaced only when the
//     notice gets through, so a page missed today is sent after the next deploy.
//
// The key proves the notice comes from this site. It is public by design: the
// search engine reads it at https://grassfed.food/{KEY}.txt (public/{KEY}.txt).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const HOST = 'grassfed.food';
export const KEY = 'ab0a493ef0e1ca4e8315ea8650f251f0';
export const KEY_URL = `https://${HOST}/${KEY}.txt`;
export const ENDPOINT = 'https://www.bing.com/indexnow';
const MAX_URLS = 10000; // the protocol's limit for one notice
// With no earlier record (the first run, or a lost one) every page would look
// new. IndexNow asks sites not to send everything, so only these are sent.
export const WITHOUT_RECORD = /^\/raw-milk\//;

const DROP = /<(script|style|svg|select|noscript)\b[\s\S]*?<\/\1>/gi;

// The words a reader sees, with markup and spacing taken out.
export function pageWords(html) {
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '';
  const description = html.match(/<meta[^>]*name="description"[^>]*>/i)?.[0].match(/content="([^"]*)"/i)?.[1] ?? '';
  const main = html.match(/<main[\s\S]*<\/main>/i)?.[0] ?? html;
  return [title, description, main.replace(DROP, ' ').replace(/<[^>]+>/g, ' ')].map((s) => s.replace(/\s+/g, ' ').trim()).join('\n');
}

export const fingerprint = (html) => crypto.createHash('sha256').update(pageWords(html)).digest('hex').slice(0, 16);

// Every address in the built sitemap, with its page's fingerprint.
export function recordPages(dist) {
  const pages = {};
  const maps = fs.readdirSync(dist).filter((n) => /^sitemap-\d+\.xml$/.test(n));
  for (const m of maps) {
    for (const [, loc] of fs.readFileSync(path.join(dist, m), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const { host, pathname } = new URL(loc);
      if (host !== HOST) throw new Error(`The sitemap lists ${loc}, which is not on ${HOST}.`);
      pages[pathname] = fingerprint(fs.readFileSync(path.join(dist, decodeURIComponent(pathname), 'index.html'), 'utf8'));
    }
  }
  if (!Object.keys(pages).length) throw new Error(`No sitemap addresses found in ${dist}.`);
  return pages;
}

// before: the last accepted record, or null when there is none.
export function changedPages(now, before) {
  if (!before) return { added: Object.keys(now).filter((p) => WITHOUT_RECORD.test(p)).sort(), changed: [], gone: [] };
  return {
    added: Object.keys(now).filter((p) => !(p in before)).sort(),
    changed: Object.keys(now).filter((p) => p in before && before[p] !== now[p]).sort(),
    gone: Object.keys(before).filter((p) => !(p in now)).sort(),
  };
}

// What to keep after a notice. A 200 settles every page. A 202 means the key
// file was still to be checked, and a failed check would lose the notice, so
// those pages get a "?" and go out once more with the next deploy, never twice.
export function nextRecord(now, before, paths, checked) {
  const next = { ...now };
  if (checked) return next;
  for (const p of paths) if (!before?.[p]?.endsWith('?')) next[p] = `${now[p] ?? 'gone'}?`;
  return next;
}

const MEANING = {
  200: 'accepted',
  202: 'received, with the key file still to be checked, so these pages go out once more after the next deploy',
  400: 'refused: the notice is badly formed',
  403: 'refused: the key file is missing or does not match',
  422: 'refused: an address is not on this site, or the key does not fit the rules',
  429: 'refused for now: too many notices',
};

export async function sendNotice(paths, fetchImpl = fetch) {
  const res = await fetchImpl(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_URL, urlList: paths.map((p) => `https://${HOST}${p}`) }),
    signal: AbortSignal.timeout(30000),
  });
  const detail = (await res.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
  return { status: res.status, meaning: MEANING[res.status] ?? 'unexpected answer', detail };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The key file goes live with the same deploy, so give it a minute to appear.
export async function keyFileLive(fetchImpl = fetch, tries = 7, wait = 10000) {
  for (let i = 0; i < tries; i++) {
    if (i) await sleep(wait);
    const res = await fetchImpl(KEY_URL, { signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (res?.ok && (await res.text()).trim() === KEY) return true;
  }
  return false;
}

const readJson = (file) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null);
const list = (name, paths) => {
  if (!paths.length) return;
  console.log(`${name}: ${paths.length}`);
  for (const p of paths.slice(0, 40)) console.log(`  ${p}`);
  if (paths.length > 40) console.log(`  and ${paths.length - 40} more`);
};

async function send(newFile, sentFile, dryRun) {
  const now = readJson(newFile);
  if (!now) throw new Error(`${newFile} is missing.`);
  const before = readJson(sentFile);
  if (!before) console.log('No earlier record, so only the raw milk pages are sent and a record is started.');
  const { added, changed, gone } = changedPages(now, before);
  list('New', added);
  list('Changed', changed);
  list('Gone', gone);
  const paths = [...added, ...changed, ...gone];
  let checked = true;
  const accept = () => {
    fs.mkdirSync(path.dirname(sentFile), { recursive: true });
    fs.writeFileSync(sentFile, JSON.stringify(nextRecord(now, before, paths, checked)));
    if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'accepted=true\n');
  };
  if (dryRun) return console.log(`Dry run: ${paths.length} addresses would be sent to ${ENDPOINT}. Nothing was sent.`);
  if (!paths.length) {
    console.log('No page changed, so there is nothing to send.');
    return accept();
  }
  if (!(await keyFileLive())) throw new Error(`The key file is not live at ${KEY_URL}. Nothing was sent.`);
  for (let i = 0; i < paths.length; i += MAX_URLS) {
    const part = paths.slice(i, i + MAX_URLS);
    let answer;
    try {
      answer = await sendNotice(part);
    } catch (err) {
      answer = { status: 0, meaning: `no answer (${err.message})`, detail: '' };
    }
    const line = `Bing answered ${answer.status} to ${part.length} addresses: ${answer.meaning}. ${answer.detail}`.trim();
    if (answer.status === 200 || answer.status === 202) {
      console.log(line);
      if (answer.status === 202) checked = false;
      continue;
    }
    // A wrong key or address needs a fix, so fail. Anything else passes by
    // itself: warn, and the same pages go out after the next deploy.
    if ([400, 403, 422].includes(answer.status)) throw new Error(line);
    console.log(`::warning::${line} The same pages will be sent after the next deploy.`);
    return;
  }
  accept();
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [command, a, b] = process.argv.slice(2);
  try {
    if (command === 'record' && a && b) {
      const pages = recordPages(a);
      fs.writeFileSync(b, JSON.stringify(pages));
      console.log(`Recorded ${Object.keys(pages).length} pages.`);
    } else if (command === 'send' && a && b) {
      await send(a, b, process.argv.includes('--dry-run'));
    } else {
      throw new Error('Use: indexnow.mjs record <dist> <new.json>, or indexnow.mjs send <new.json> <sent.json> [--dry-run]');
    }
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}

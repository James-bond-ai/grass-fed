// Reads the product list a farm's online shop publishes, without opening a
// browser. Three common shop systems offer one: Shopify (/products.json),
// WooCommerce (/wp-json/wc/store/v1/products) and Squarespace (?format=json).
// Shops on other systems are skipped. Respects robots.txt, asks each site for
// one thing at a time and waits between requests.
//
// Shopify shops show prices in the currency of the country a visitor seems to
// be in, and GitHub's computers can be anywhere. So we ask as a US visitor, and
// skip a shop that answers in another currency.
export const UA = 'Mozilla/5.0 (compatible; grassfed.food-prices/1.0; +https://grassfed.food/methodology/)';
const PAUSE = 1000;
const MAX_PAGES = 6;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// robots.txt: longest match wins, * and $ are wildcards, Allow wins a tie.
export function parseRobots(text, me = 'grassfed') {
  const groups = [];
  let cur = null;
  let lastWasAgent = false;
  for (const raw of text.split('\n')) {
    const line = raw.replace(/#.*$/, '').trim();
    const i = line.indexOf(':');
    if (i < 0) continue;
    const key = line.slice(0, i).trim().toLowerCase();
    const val = line.slice(i + 1).trim();
    if (key === 'user-agent') {
      if (!lastWasAgent) groups.push((cur = { agents: [], rules: [] }));
      cur.agents.push(val.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (cur && (key === 'allow' || key === 'disallow') && val) cur.rules.push({ allow: key === 'allow', path: val });
    }
  }
  const mine = groups.filter((g) => g.agents.some((a) => a.includes(me)));
  return (mine.length ? mine : groups.filter((g) => g.agents.includes('*'))).flatMap((g) => g.rules);
}
const toRe = (p) => new RegExp(`^${p.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\$(?!$)/g, '\\$')}`);
export function robotsAllow(rules, target) {
  let best = null;
  for (const r of rules) {
    if (toRe(r.path).test(target) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
  }
  return !best || best.allow;
}

// One polite client per website.
export function client(fetchImpl = fetch, pause = PAUSE) {
  const robots = new Map();
  const get = async (url, accept) => {
    const res = await fetchImpl(url, { headers: { 'User-Agent': UA, Accept: accept, 'Accept-Language': 'en-US,en', Cookie: 'localization=US; cart_currency=USD' }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
    return { ok: res.ok, status: res.status, url: res.url || url, currency: (res.headers.get('set-cookie') ?? '').match(/cart_currency=([A-Z]{3})/)?.[1] ?? null, text: await res.text() };
  };
  return async (url, accept = 'application/json') => {
    const u = new URL(url);
    if (!robots.has(u.origin)) {
      // No robots.txt means no rules. A site that won't answer is left alone.
      const r = await get(`${u.origin}/robots.txt`, 'text/plain');
      if (r.status >= 500 || r.status === 403 || r.status === 429) throw new Error(`robots.txt answered ${r.status}`);
      robots.set(u.origin, r.ok && !/<html/i.test(r.text.slice(0, 500)) ? parseRobots(r.text) : []);
      await sleep(pause);
    }
    if (!robotsAllow(robots.get(u.origin), u.pathname + u.search)) return { ok: false, status: 'robots' };
    const r = await get(url, accept);
    await sleep(pause);
    return r;
  };
}

const json = (r) => { try { return r.ok ? JSON.parse(r.text) : null; } catch { return null; } };
export const plain = (html) => String(html ?? '')
  .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;|&#0?38;/g, '&').replace(/&#8217;|&#0?39;|&rsquo;/g, "'").replace(/&#8211;|&#8212;|&ndash;|&mdash;/g, '-').replace(/&frac12;|½/g, '1/2').replace(/&frac14;|¼/g, '1/4').replace(/&quot;|&#8220;|&#8221;/g, '"')
  .replace(/\s+/g, ' ').trim();

// Every shop becomes a list of { title, option, price, available, grams, text, url }.
export function fromShopify(data, origin) {
  return data.products.flatMap((p) => (p.variants ?? []).map((v) => ({
    title: plain(p.title), option: v.title === 'Default Title' ? '' : plain(v.title), price: Number(v.price), available: v.available !== false,
    grams: v.grams || null, text: `${plain(p.body_html).slice(0, 8000)}`, type: plain(p.product_type), url: `${origin}/products/${p.handle}`,
  })));
}
export function fromWoo(list, origin) {
  return list.filter((p) => p.prices?.currency_code === 'USD').map((p) => {
    const unit = 10 ** (p.prices.currency_minor_unit ?? 2);
    const range = p.prices.price_range;
    return {
      title: plain(p.name), option: '', price: Number(p.prices.price) / unit, price_high: range ? Number(range.max_amount) / unit : null,
      available: p.is_in_stock !== false, grams: null, text: `${plain(p.short_description)} ${plain(p.description)}`.slice(0, 8000),
      type: (p.categories ?? []).map((c) => plain(c.name)).join(', '), url: p.permalink ?? origin,
    };
  });
}
export function fromSquarespace(data, origin) {
  return (data.items ?? []).flatMap((p) => (p.variants ?? []).map((v) => ({
    title: plain(p.title), option: Object.values(v.attributes ?? {}).map(plain).join(' / '),
    price: Number(v.onSale ? v.salePriceMoney?.value : v.priceMoney?.value) || (v.onSale ? v.salePrice : v.price) / 100,
    available: v.unlimited || v.qtyInStock > 0, grams: null, text: `${plain(p.excerpt)} ${plain(p.body)}`.slice(0, 8000), type: (p.categories ?? []).join(', '), url: `${origin}${p.fullUrl ?? ''}`,
  })));
}

// Tries the farm's own site and its ordering page. Returns { system, items } or
// { system: null, why }.
export async function readShop(farm, get = client()) {
  const starts = [...new Set([farm.ordering_url, farm.website].filter((u) => /^https?:/.test(u ?? '')))];
  const origins = [...new Set(starts.map((u) => new URL(u).origin))];
  const why = [];
  for (const origin of origins) {
    try {
      const items = [];
      let currency = null;
      for (let page = 1; page <= MAX_PAGES; page++) {
        const r = await get(`${origin}/products.json?limit=250&page=${page}&country=US&currency=USD`);
        if (r.status === 'robots') why.push('robots.txt');
        const d = json(r);
        if (!Array.isArray(d?.products)) break;
        if (r.currency && r.currency !== 'USD') return { system: null, why: `prices shown in ${r.currency}` };
        currency = r.currency;
        items.push(...fromShopify(d, new URL(r.url).origin));
        if (d.products.length < 250) break;
      }
      if (items.length) return { system: 'shopify', currency, items };
      for (let page = 1; page <= MAX_PAGES; page++) {
        const r = await get(`${origin}/wp-json/wc/store/v1/products?per_page=100&page=${page}`);
        const d = json(r);
        if (!Array.isArray(d) || !d.length || !d[0].prices) break;
        items.push(...fromWoo(d, origin));
        if (d.length < 100) break;
      }
      if (items.length) return { system: 'woocommerce', items };
    } catch (e) {
      why.push(String(e.cause?.code ?? e.message).slice(0, 60));
    }
  }
  for (const start of starts) {
    try {
      const u = new URL(start);
      if (u.pathname === '/') u.pathname = '/shop';
      u.search = '?format=json';
      const r = await get(u.href);
      if (r.status === 'robots') { why.push('robots.txt'); continue; }
      const d = json(r);
      const items = d?.items ? fromSquarespace(d, u.origin) : [];
      if (items.length) return { system: 'squarespace', items };
    } catch (e) {
      why.push(String(e.cause?.code ?? e.message).slice(0, 60));
    }
  }
  return { system: null, why: [...new Set(why)].join('; ') || 'no product list' };
}

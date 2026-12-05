import Schema from '@deepseek-ai/schemastery';
import { SaxesParser } from 'saxes';
import { HttpFetchProvider } from '@deepseek-ai/dsh-web-fetch-http';

export const name = 'sub-search';
export const inject = ['web', 'credentials'];
export const Config = Schema.object({
  provider: Schema.union(['iflow', 'bing', 'bing-rss']).default('iflow').volatile(),
  iflowBaseUrl: Schema.string().default('https://platform.iflow.cn').volatile(),
  bingBaseUrl: Schema.string().default('https://api.bing.microsoft.com').volatile(),
  bingRssBaseUrl: Schema.string().default('https://www.bing.com').volatile(),
  maxResults: Schema.number().min(1).max(50).step(1).default(10).volatile(),
});
const LIMIT = 2_000_000;
const CHARS = 100_000;
const TIMEOUT = 30_000;
function endpoint(base, path) {
  let url;
  try { url = new URL(base); } catch { throw new Error('Invalid provider base URL'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new Error('Provider base URL must be HTTPS without credentials, query or fragment');
  url.pathname = `${url.pathname.replace(/\/$/, '')}${path}`;
  return url;
}
function target(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error('Invalid fetch URL'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('Invalid fetch URL');
  return url.href;
}
function abort(signal) { if (signal?.aborted) throw new DOMException('Aborted', 'AbortError'); }
// Bound upstream reads and never follow redirects carrying API credentials.
async function request(url, options, signal) {
  abort(signal);
  const combined = signal ? AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT)]) : AbortSignal.timeout(TIMEOUT);
  try {
    const response = await fetch(url, { ...options, redirect: 'error', signal: combined });
    if (!response.ok) throw new Error(`Provider HTTP ${response.status}`);
    const length = Number(response.headers.get('content-length'));
    if (length > LIMIT) { await response.body?.cancel(); throw new Error('Provider response too large'); }
    const reader = response.body?.getReader();
    if (!reader) throw new Error('Provider response has no body');
    const chunks = []; let size = 0;
    try { while (true) { const { value, done } = await reader.read(); if (done) break; size += value.byteLength; if (size > LIMIT) throw new Error('Provider response too large'); chunks.push(value); } }
    finally { await reader.cancel().catch(() => {}); }
    const all = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { all.set(chunk, offset); offset += chunk.length; }
    return new TextDecoder().decode(all);
  } catch (e) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    if (combined.aborted) throw new Error('Provider request timed out');
    if (/^Provider (HTTP \d+|response too large|response has no body)$/.test(e?.message || '')) throw e;
    throw new Error('Provider request failed');
  }
}
function json(text) { try { return JSON.parse(text); } catch { throw new Error('Invalid provider JSON'); } }
function rss(text) {
  const parser = new SaxesParser(); const items = []; let item, field, depth = 0, fieldDepth = 0;
  parser.ondoctype = () => { throw new Error('RSS DTD not allowed'); };
  parser.on('doctype', () => { throw new Error('RSS DTD not allowed'); });
  parser.on('opentag', node => { depth++; const n = node.name.toLowerCase(); if (n === 'item' && !item) item = {}; else if (item && ['title', 'link', 'description', 'pubdate'].includes(n) && !field) { field = n; fieldDepth = depth; item[field] = ''; } });
  const append = s => { if (item && field) item[field] += s; };
  parser.on('text', append); parser.on('cdata', append);
  parser.on('closetag', node => { if (field && depth === fieldDepth) field = undefined; if (node.name.toLowerCase() === 'item' && item) { items.push(item); item = undefined; } depth--; });
  try { parser.write(text).close(); } catch { throw new Error('Invalid or unsafe RSS XML'); }
  return items;
}
function sources(rows, limit, map) {
  const found = [];
  for (const row of rows) { const s = map(row); try { s.url = target(s.url); } catch { continue; } found.push(s); }
  return { sources: found.slice(0, limit), truncated: found.length > limit };
}
export function apply(ctx, config) {
  const defaults = { provider: 'iflow', iflowBaseUrl: 'https://platform.iflow.cn', bingBaseUrl: 'https://api.bing.microsoft.com', bingRssBaseUrl: 'https://www.bing.com', maxResults: 10 };
  // Read volatile settings per operation so saved changes take effect immediately.
  const current = () => {
    const cfg = Object.fromEntries(Object.entries(defaults).map(([k, fallback]) => [k, config[k]?.get?.() ?? fallback]));
    if (!['iflow', 'bing', 'bing-rss'].includes(cfg.provider) || !Number.isInteger(cfg.maxResults) || cfg.maxResults < 1 || cfg.maxResults > 50) throw new Error('Invalid sub-search configuration');
    for (const base of [cfg.iflowBaseUrl, cfg.bingBaseUrl, cfg.bingRssBaseUrl]) endpoint(base, '/');
    cfg.base = cfg.provider === 'iflow' ? cfg.iflowBaseUrl : cfg.provider === 'bing' ? cfg.bingBaseUrl : cfg.bingRssBaseUrl;
    return cfg;
  };
  current();
  const key = async cfg => { try { return (await ctx.credentials.resolve(cfg.provider === 'iflow' ? 'SUB_SEARCH_IFLOW' : 'SUB_SEARCH_BING'))?.value; } catch { throw new Error('Credential resolution failed'); } };
  const ready = async () => { const cfg = current(); return cfg.provider === 'bing-rss' || !!(await key(cfg)); };
  const auth = async cfg => { const value = await key(cfg); if (!value) throw new Error('Provider credential is not configured'); return value; };
  const post = async (cfg, path, body, signal) => {
    abort(signal); const secret = await auth(cfg); abort(signal);
    const data = json(await request(endpoint(cfg.base, path), { method: 'POST', headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) }, signal));
    if (data?.success !== true || !data.data || typeof data.data !== 'object') throw new Error('Provider returned an error');
    return data.data;
  };
  const common = { id: 'sub-search', title: 'Sub Search', description: 'iFlow, Bing RSS, or retired Bing Search API compatibility.', available: () => true, ready };
  const search = { ...common, async search(req, signal) {
    abort(signal); const cfg = current(); if (typeof req.query !== 'string' || !req.query.trim() || req.query.length > 8192) throw new Error('Invalid search query');
    if (req.maxResults !== undefined && (!Number.isInteger(req.maxResults) || req.maxResults < 1)) throw new Error('Invalid maxResults');
    const limit = Math.min(cfg.maxResults, req.maxResults ?? cfg.maxResults);
    if (cfg.provider === 'iflow') { const data = await post(cfg, '/api/search/webSearch', { keywords: req.query, num: limit }, signal); if (!Array.isArray(data.organic)) throw new Error('Invalid provider response'); return sources(data.organic, limit, r => ({ url: r?.link, title: r?.title, snippet: r?.snippet, publishedAt: r?.date ?? undefined })); }
    const url = endpoint(cfg.base, cfg.provider === 'bing' ? '/v7.0/search' : '/search'); url.searchParams.set('q', req.query);
    const headers = {};
    if (cfg.provider === 'bing') { headers['Ocp-Apim-Subscription-Key'] = await auth(cfg); url.searchParams.set('count', String(limit)); }
    else url.searchParams.set('format', 'rss');
    const text = await request(url, { method: 'GET', headers }, signal);
    if (cfg.provider === 'bing') { const data = json(text); if (!Array.isArray(data?.webPages?.value)) { if (data?.webPages === undefined && !data?.error) return { sources: [], truncated: false }; throw new Error('Invalid provider response'); } return sources(data.webPages.value, limit, r => ({ url: r?.url, title: r?.name, snippet: r?.snippet, publishedAt: r?.datePublished })); }
    return sources(rss(text), limit, r => ({ url: r.link?.trim(), title: r.title, snippet: r.description, publishedAt: r.pubdate }));
  } };
  // Bing exposes search only; use Harness's bounded HTTP provider for retrieval.
  const local = new HttpFetchProvider({ maxResponseBytes: 2_000_000, maxBodyChars: CHARS, timeoutMs: TIMEOUT, maxRedirects: 3, userAgent: 'sub-search/1.0' });
  const fetchProvider = { ...common, ready: async () => { const cfg = current(); return cfg.provider !== 'iflow' || !!(await key(cfg)); }, async fetch(req, signal) {
    const url = target(req.url); abort(signal); const cfg = current();
    if (cfg.provider !== 'iflow') return local.fetch({ url }, signal);
    const data = await post(cfg, '/api/search/webFetch', { url }, signal);
    if (typeof data.content !== 'string') throw new Error('Invalid provider response');
    return { url: typeof data.url === 'string' ? target(data.url) : url, statusCode: 200, body: { kind: 'text', content: data.content.slice(0, CHARS) }, truncated: data.content.length > CHARS };
  } };
  ctx.inject(['settings'], child => {
    child.effect(() => child.settings.configure({ auto: false }, ctx.fiber), 'sub-search settings');
  });
  ctx.effect(() => ctx.web.registerSearchProvider(search), 'sub-search search');
  ctx.effect(() => ctx.web.registerFetchProvider(fetchProvider), 'sub-search fetch');
}

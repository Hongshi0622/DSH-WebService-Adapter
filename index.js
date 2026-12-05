import Schema from '@deepseek-ai/schemastery';
import { SaxesParser } from 'saxes';
import { HttpFetchProvider } from '@deepseek-ai/dsh-web-fetch-http';
import { searchFree } from './providers-free.js';
import { searchCommercial, fetchCommercial } from './providers-commercial.js';
import { searchChina, fetchChina } from './providers-china.js';
import { searchExtra } from './providers-extra.js';
import { searchZhihu } from './providers-zhihu.js';
import { searchBaidu } from './providers-baidu.js';

const EXTRA = {
  searxng: ['http://127.0.0.1:8080', 'none'],
  openalex: ['https://api.openalex.org', 'optional'],
  'semantic-scholar': ['https://api.semanticscholar.org', 'optional'],
  jina: ['https://s.jina.ai', 'optional'],
  exa: ['https://api.exa.ai', 'required'],
  tavily: ['https://api.tavily.com', 'required'],
  firecrawl: ['https://api.firecrawl.dev', 'required'],
  parallel: ['https://api.parallel.ai', 'required'],
  brave: ['https://api.search.brave.com', 'required'],
  serpapi: ['https://serpapi.com', 'required'],
  you: ['https://ydc-index.io', 'required'],
  'google-cse': ['https://customsearch.googleapis.com', 'required'],
  perplexity: ['https://api.perplexity.ai', 'required'],
  baidu: ['https://qianfan.baidubce.com', 'required'],
  zhihu: ['https://developer.zhihu.com', 'required'],
  'zhihu-global': ['https://developer.zhihu.com', 'required'],
  zhipu: ['https://open.bigmodel.cn', 'required'],
  kimi: ['https://api.moonshot.cn', 'required'],
  tinyfish: ['https://api.search.tinyfish.ai', 'required'],
};
const field = id => id.replace(/-/g, '_');
const baseField = id => `${field(id)}BaseUrl`;
const anonymousField = id => `${field(id)}Anonymous`;

export const name = 'sub-search';
export const inject = ['web', 'credentials'];
export const Config = Schema.object({
  provider: Schema.union(['iflow', 'bing', 'bing-rss', ...Object.keys(EXTRA)]).default('iflow').volatile(),
  iflowBaseUrl: Schema.string().default('https://platform.iflow.cn').volatile(),
  bingBaseUrl: Schema.string().default('https://api.bing.microsoft.com').volatile(),
  bingRssBaseUrl: Schema.string().default('https://www.bing.com').volatile(),
  maxResults: Schema.number().min(1).max(50).step(1).default(10).volatile(),
  ...Object.fromEntries(Object.entries(EXTRA).map(([id, [base]]) => [baseField(id), Schema.string().default(base).volatile()])),
  ...Object.fromEntries(Object.entries(EXTRA).filter(([, [, auth]]) => auth === 'optional').map(([id]) => [anonymousField(id), Schema.boolean().default(true).volatile()])),
  jinaFetchBaseUrl: Schema.string().default('https://r.jina.ai').volatile(),
  tinyfishFetchBaseUrl: Schema.string().default('https://api.fetch.tinyfish.ai').volatile(),
  googleCx: Schema.string().default('').volatile(),
});
const LIMIT = 2_000_000;
const CHARS = 100_000;
const TIMEOUT = 30_000;
function endpoint(base, path, allowHttp = false) {
  let url;
  try { url = new URL(base); } catch { throw new Error('Invalid provider base URL'); }
  if ((url.protocol !== 'https:' && !(allowHttp && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash) throw new Error('Provider base URL must be HTTPS without credentials, query or fragment (HTTP is allowed only for SearXNG)');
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
async function request(url, options, signal, timeoutMs = TIMEOUT) {
  abort(signal);
  const combined = signal ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs);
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
  const defaults = { provider: 'iflow', iflowBaseUrl: 'https://platform.iflow.cn', bingBaseUrl: 'https://api.bing.microsoft.com', bingRssBaseUrl: 'https://www.bing.com', maxResults: 10,
    ...Object.fromEntries(Object.entries(EXTRA).map(([id, [base]]) => [baseField(id), base])),
    ...Object.fromEntries(Object.entries(EXTRA).filter(([, [, auth]]) => auth === 'optional').map(([id]) => [anonymousField(id), true])),
    jinaFetchBaseUrl: 'https://r.jina.ai', tinyfishFetchBaseUrl: 'https://api.fetch.tinyfish.ai', googleCx: '' };
  // Read volatile settings per operation so saved changes take effect immediately.
  const current = () => {
    const cfg = Object.fromEntries(Object.entries(defaults).map(([k, fallback]) => [k, config[k]?.get?.() ?? fallback]));
    if (!['iflow', 'bing', 'bing-rss', ...Object.keys(EXTRA)].includes(cfg.provider) || !Number.isInteger(cfg.maxResults) || cfg.maxResults < 1 || cfg.maxResults > 50) throw new Error('Invalid sub-search configuration');
    cfg.base = cfg.provider === 'iflow' ? cfg.iflowBaseUrl : cfg.provider === 'bing' ? cfg.bingBaseUrl : cfg.provider === 'bing-rss' ? cfg.bingRssBaseUrl : cfg[baseField(cfg.provider)];
    endpoint(cfg.base, '/', cfg.provider === 'searxng');
    cfg.fetchBase = cfg.provider === 'jina' ? cfg.jinaFetchBaseUrl : cfg.provider === 'tinyfish' ? cfg.tinyfishFetchBaseUrl : cfg.base;
    endpoint(cfg.fetchBase, '/', cfg.provider === 'searxng');
    return cfg;
  };
  current();
  const key = async cfg => {
    const mode = EXTRA[cfg.provider]?.[1];
    if (cfg.provider === 'bing-rss' || mode === 'none' || (mode === 'optional' && cfg[anonymousField(cfg.provider)])) return undefined;
    const ref = cfg.provider === 'iflow' ? 'SUB_SEARCH_IFLOW' : cfg.provider === 'bing' ? 'SUB_SEARCH_BING' : cfg.provider === 'zhihu-global' ? 'SUB_SEARCH_ZHIHU' : `SUB_SEARCH_${field(cfg.provider).toUpperCase()}`;
    try { return (await ctx.credentials.resolve(ref))?.value; } catch { throw new Error('Credential resolution failed'); }
  };
  const ready = async () => { const cfg = current(); if (cfg.provider === 'google-cse' && !cfg.googleCx.trim()) return false; return cfg.provider === 'bing-rss' || EXTRA[cfg.provider]?.[1] === 'none' || (EXTRA[cfg.provider]?.[1] === 'optional' && cfg[anonymousField(cfg.provider)]) || !!(await key(cfg)); };
  const auth = async cfg => { const value = await key(cfg); if (!value) throw new Error('Provider credential is not configured'); return value; };
  const post = async (cfg, path, body, signal) => {
    abort(signal); const secret = await auth(cfg); abort(signal);
    const data = json(await request(endpoint(cfg.base, path), { method: 'POST', headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) }, signal));
    if (data?.success !== true || !data.data || typeof data.data !== 'object') throw new Error('Provider returned an error');
    return data.data;
  };
  const requestJson = async (url, options, signal) => json(await request(url, options, signal));
  const requestText = request;
  const common = { id: 'sub-search', title: 'Sub Search', description: { en: 'Configurable search and page retrieval providers.', zh: '可配置的网页搜索和抓取服务。' }, available: () => true, ready };
  const search = { ...common, async search(req, signal) {
    abort(signal); const cfg = current(); if (typeof req.query !== 'string' || !req.query.trim() || req.query.length > 8192) throw new Error('Invalid search query');
    if (req.maxResults !== undefined && (!Number.isInteger(req.maxResults) || req.maxResults < 1)) throw new Error('Invalid maxResults');
    const limit = Math.min(cfg.maxResults, req.maxResults ?? cfg.maxResults);
    if (cfg.provider === 'iflow') { const data = await post(cfg, '/api/search/webSearch', { keywords: req.query, num: limit }, signal); if (!Array.isArray(data.organic)) throw new Error('Invalid provider response'); return sources(data.organic, limit, r => ({ url: r?.link, title: r?.title, snippet: r?.snippet, publishedAt: r?.date ?? undefined })); }
    if (EXTRA[cfg.provider]) {
      const secret = await key(cfg); abort(signal);
      if ((EXTRA[cfg.provider][1] === 'required' || (EXTRA[cfg.provider][1] === 'optional' && !cfg[anonymousField(cfg.provider)])) && !secret) throw new Error('Provider credential is not configured');
      const args = { baseUrl: cfg.base, query: req.query, limit, key: secret, signal, requestJson, requestText, extra: { googleCx: cfg.googleCx } };
      const result = await searchFree(cfg.provider, args) ?? await searchCommercial(cfg.provider, args) ?? await searchChina(cfg.provider, args) ?? await searchExtra(cfg.provider, args) ?? await searchZhihu(cfg.provider, args) ?? await searchBaidu(cfg.provider, args);
      if (!result || !Array.isArray(result.sources)) throw new Error('Provider search is unavailable');
      return result;
    }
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
  const remoteFetch = ['iflow', 'jina', 'exa', 'tavily', 'firecrawl', 'parallel', 'zhipu', 'kimi', 'tinyfish'];
  const fetchProvider = { ...common, ready: async () => { const cfg = current(); return !remoteFetch.includes(cfg.provider) || await ready(); }, async fetch(req, signal) {
    const url = target(req.url); abort(signal); const cfg = current();
    if (!remoteFetch.includes(cfg.provider)) return local.fetch({ url }, signal);
    if (cfg.provider !== 'iflow') {
      const secret = await key(cfg); abort(signal);
      if ((EXTRA[cfg.provider][1] === 'required' || (EXTRA[cfg.provider][1] === 'optional' && !cfg[anonymousField(cfg.provider)])) && !secret) throw new Error('Provider credential is not configured');
      const fetchJson = cfg.provider === 'tinyfish' ? async (url, options, signal) => json(await request(url, options, signal, 150_000)) : requestJson;
      const args = { baseUrl: cfg.fetchBase, url, key: secret, signal, requestJson: fetchJson, requestText };
      const result = await fetchCommercial(cfg.provider, args) ?? await fetchChina(cfg.provider, args);
      if (!result) throw new Error('Provider fetch is unavailable');
      return result;
    }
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

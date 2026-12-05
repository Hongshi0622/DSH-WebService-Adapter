// baseUrl is a trusted, configured HTTPS API root.
// Jina uses https://s.jina.ai for search and https://r.jina.ai for fetch.
// The caller must enforce response byte limits, deadlines, and redirect policy.
const SEARCH = ['jina', 'exa', 'tavily', 'firecrawl', 'brave', 'perplexity', 'parallel'];
const FETCH = ['jina', 'exa', 'tavily', 'firecrawl', 'parallel'];
const CHARS = 100_000;
function endpoint(base, path) {
  let u; try { u = new URL(base); } catch { throw new Error('Invalid provider base URL'); }
  if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash) throw new Error('Invalid provider base URL');
  u.pathname = `${u.pathname.replace(/\/$/, '')}${path}`;
  return u;
}
function safeUrl(s) {
  try { const u = new URL(s); return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password ? u.href : undefined; } catch { return undefined; }
}
function headers(provider, key) {
  if (provider !== 'jina' && (typeof key !== 'string' || !key.trim())) throw new Error('Provider credential is not configured');
  const h = { Accept: 'application/json' };
  if (key) {
    if (provider === 'brave') h['X-Subscription-Token'] = key;
    else if (provider === 'exa' || provider === 'parallel') h['x-api-key'] = key;
    else h.Authorization = `Bearer ${key}`;
  }
  return h;
}
async function call(request, url, options, signal) {
  if (typeof request !== 'function') throw new Error('Invalid request transport');
  try { return await request(url, { ...options, redirect: 'error' }, signal); }
  catch (error) { if (signal?.aborted || error?.name === 'AbortError') throw new DOMException('Aborted', 'AbortError'); throw new Error('Provider request failed'); }
}
function post(body, h) { return { method: 'POST', headers: { ...h, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }; }
function str(v) { return typeof v === 'string' ? v : undefined; }
function sources(rows, limit, extra) {
  if (!Array.isArray(rows)) throw new Error('Invalid provider response');
  const valid = [];
  for (const r of rows) {
    const url = safeUrl(r?.url); if (!url) continue;
    valid.push({ url, title: str(r.title), snippet: str(r.snippet), publishedAt: str(r.publishedAt) });
  }
  return { sources: valid.slice(0, limit), truncated: valid.length > limit || !!extra };
}
export async function searchCommercial(provider, { baseUrl, query, limit, key, signal, requestJson } = {}) {
  if (!SEARCH.includes(provider)) return null;
  if (typeof query !== 'string' || !query.trim() || !Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error('Invalid search arguments');
  if (provider === 'firecrawl' && query.length > 500) throw new Error('Search query exceeds the provider length limit');
  const h = headers(provider, key); let u, options;
  switch (provider) {
    case 'jina': u = endpoint(baseUrl, `/${encodeURIComponent(query)}`); options = { method: 'GET', headers: h }; break;
    case 'brave': u = endpoint(baseUrl, '/res/v1/web/search'); u.searchParams.set('q', query); u.searchParams.set('count', String(Math.min(limit, 20))); u.searchParams.set('text_decorations', 'false'); options = { method: 'GET', headers: h }; break;
    case 'exa': u = endpoint(baseUrl, '/search'); options = post({ query, numResults: limit, contents: { highlights: true } }, h); break;
    case 'tavily': u = endpoint(baseUrl, '/search'); options = post({ query, max_results: Math.min(limit, 20) }, h); break;
    case 'firecrawl': u = endpoint(baseUrl, '/v2/search'); options = post({ query, limit }, h); break;
    case 'perplexity': u = endpoint(baseUrl, '/search'); options = post({ query, max_results: Math.min(limit, 20) }, h); break;
    case 'parallel': u = endpoint(baseUrl, '/v1/search'); options = post({ search_queries: [query], advanced_settings: { max_results: limit } }, h); break;
  }
  const data = await call(requestJson, u, options, signal);
  if (provider === 'firecrawl' && data?.success !== true) throw new Error('Provider returned an error');
  const rows = provider === 'jina' ? data?.data : provider === 'brave' ? data?.web?.results : provider === 'firecrawl' ? data?.data?.web : data?.results;
  if (!Array.isArray(rows)) {
    if (provider === 'brave' && data?.web === undefined && !data?.error) return sources([], limit, data?.query?.more_results_available);
    throw new Error('Invalid provider response');
  }
  return sources(rows.map(r => ({ url: r?.url, title: r?.title, snippet: provider === 'exa' ? (Array.isArray(r?.highlights) ? r.highlights.filter(x => typeof x === 'string').join('\n') : r?.text) : provider === 'parallel' ? (Array.isArray(r?.excerpts) ? r.excerpts.filter(x => typeof x === 'string').join('\n') : undefined) : r?.snippet ?? r?.description ?? r?.content, publishedAt: r?.publishedDate ?? r?.published_date ?? r?.publish_date ?? r?.date })), limit, provider === 'brave' && data?.query?.more_results_available);
}
export async function fetchCommercial(provider, { baseUrl, url, key, signal, requestJson, requestText } = {}) {
  if (!FETCH.includes(provider)) return null;
  const target = safeUrl(url); if (!target) throw new Error('Invalid fetch URL');
  const h = headers(provider, key); let data, content;
  if (provider === 'jina') {
    const u = endpoint(baseUrl, '/');
    content = await call(requestText, u, { method: 'POST', headers: { ...h, Accept: 'text/plain', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ url: target }).toString() }, signal);
  } else {
    const path = provider === 'exa' ? '/contents' : provider === 'tavily' ? '/extract' : provider === 'parallel' ? '/v1/extract' : '/v2/scrape';
    const body = provider === 'exa' ? { urls: [target], text: true } : provider === 'tavily' ? { urls: [target] } : provider === 'parallel' ? { urls: [target], advanced_settings: { full_content: true } } : { url: target, formats: ['markdown'] };
    data = await call(requestJson, endpoint(baseUrl, path), post(body, h), signal);
    if (provider === 'firecrawl') { if (data?.success !== true) throw new Error('Provider returned an error'); content = data?.data?.markdown; }
    else content = provider === 'exa' ? data?.results?.[0]?.text : provider === 'parallel' ? data?.results?.[0]?.full_content : data?.results?.[0]?.raw_content;
  }
  if (typeof content !== 'string') throw new Error('Invalid provider response');
  const upstreamStatus = provider === 'firecrawl' ? data?.data?.metadata?.statusCode : undefined;
  const statusCode = Number.isInteger(upstreamStatus) && upstreamStatus >= 100 && upstreamStatus <= 599 ? upstreamStatus : 200;
  return { url: target, statusCode, body: { kind: 'text', content: content.slice(0, CHARS) }, truncated: content.length > CHARS };
}

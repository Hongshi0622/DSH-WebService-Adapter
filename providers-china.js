// Transport policy, timeouts, size limits and redirect handling belong to requestJson.
const PROVIDERS = ['zhipu', 'tinyfish', 'kimi'];
const CHARS = 100_000;

function endpoint(baseUrl, path = '') {
  const url = new URL(baseUrl);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new Error('Invalid provider base URL');
  url.pathname = `${url.pathname.replace(/\/$/, '')}${path}` || '/';
  return url;
}
function target(value) {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error();
    return url.href;
  } catch { throw new Error('Invalid fetch URL'); }
}
function text(value) { return typeof value === 'string' ? value : undefined; }
function headers(provider, key) {
  if (typeof key !== 'string' || !key.trim()) throw new Error('Provider credential is not configured');
  return { Accept: 'application/json', ...(provider === 'tinyfish' ? { 'X-API-Key': key } : { Authorization: `Bearer ${key}` }) };
}
function sources(rows, limit, provider) {
  const found = [];
  for (const row of rows) {
    let url;
    try { url = target(provider === 'zhipu' ? row?.link : row?.url); } catch { continue; }
    found.push({ url, title: text(row?.title), snippet: text(provider === 'zhipu' ? row?.content : row?.snippet), publishedAt: text(provider === 'zhipu' ? row?.publish_date : row?.date) });
  }
  return { sources: found.slice(0, limit), truncated: found.length > limit };
}

/** Search one supported provider, or return null for an unrecognized provider. */
export async function searchChina(provider, { baseUrl, query, limit, key, signal, requestJson } = {}) {
  if (!PROVIDERS.includes(provider)) return null;
  if (typeof query !== 'string' || !query.trim() || !Number.isInteger(limit) || limit < 1 || limit > 100 || typeof requestJson !== 'function') throw new Error('Invalid search arguments');
  if ((provider === 'zhipu' && query.length > 70) || (provider === 'tinyfish' && query.length > 2000)) throw new Error('Search query exceeds the provider length limit');
  const h = headers(provider, key);
  let url, options;
  if (provider === 'tinyfish') {
    url = endpoint(baseUrl);
    url.searchParams.set('query', query);
    options = { method: 'GET', headers: h };
  } else {
    url = endpoint(baseUrl, provider === 'zhipu' ? '/api/paas/v4/web_search' : '/v1/tools/search');
    const body = provider === 'zhipu'
      ? { search_query: query, search_engine: 'search_std', search_intent: false, count: Math.min(limit, 50) }
      : { text_query: query, limit: Math.min(limit, 20) };
    options = { method: 'POST', headers: { ...h, 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
  }
  const data = await requestJson(url, options, signal);
  const rows = provider === 'zhipu' ? data?.search_result : provider === 'kimi' ? data?.search_results : data?.results;
  if (!Array.isArray(rows)) throw new Error('Invalid provider response');
  return sources(rows, limit, provider);
}

/** Fetch a page with a supported provider, or return null if unrecognized. */
export async function fetchChina(provider, { baseUrl, url, key, signal, requestJson } = {}) {
  if (!PROVIDERS.includes(provider)) return null;
  if (typeof requestJson !== 'function') throw new Error('Invalid fetch arguments');
  const requested = target(url);
  const h = headers(provider, key);
  const path = provider === 'zhipu' ? '/api/paas/v4/reader' : provider === 'kimi' ? '/v1/tools/fetch' : '';
  const payload = provider === 'tinyfish' ? { urls: [requested], format: 'markdown' } : { url: requested };
  const data = await requestJson(endpoint(baseUrl, path), { method: 'POST', headers: { ...h, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }, signal);
  let content, resultUrl;
  if (provider === 'zhipu') { content = data?.reader_result?.content; resultUrl = data?.reader_result?.url; }
  else if (provider === 'kimi') { content = data?.markdown; resultUrl = data?.url; }
  else {
    if (!Array.isArray(data?.results) || !Array.isArray(data?.errors)) throw new Error('Invalid provider response');
    if (data.errors.length === 1 && data.results.length === 0 && Number.isInteger(data.errors[0]?.status) && data.errors[0].status >= 400 && data.errors[0].status <= 599) {
      return { url: requested, statusCode: data.errors[0].status, body: { kind: 'text', content: 'Target page returned an HTTP error.' }, truncated: false };
    }
    if (data.errors.length || data.results.length !== 1) throw new Error('Provider failed to fetch URL');
    content = data.results[0]?.text; resultUrl = data.results[0]?.final_url || data.results[0]?.url;
  }
  if (typeof content !== 'string') throw new Error('Invalid provider response');
  return { url: resultUrl ? target(resultUrl) : requested, statusCode: 200, body: { kind: 'text', content: content.slice(0, CHARS) }, truncated: content.length > CHARS };
}

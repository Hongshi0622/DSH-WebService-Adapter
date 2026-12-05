// Additional search providers. baseUrl is a trusted configured HTTPS API root;
// the caller must enforce timeouts, byte limits, and a safe redirect policy.
//
// serpapi: https://serpapi.com/search-api.md
//   baseUrl https://serpapi.com ; GET /search ; api_key=key, engine=google,
//   q=query, output=json. One page only (Google controls page size); limit is
//   applied locally. organic_results[].link/title/snippet/date; pagination.next.
// google-cse: https://developers.google.com/custom-search/v1/reference/rest/v1/cse/list
//   https://developers.google.com/custom-search/v1/overview
//   baseUrl https://customsearch.googleapis.com ; GET /customsearch/v1 ;
//   key=API key, cx=extra.googleCx (engine ID, not a credential), q=query,
//   num=min(limit,10). items[].link/title/snippet; queries.nextPage indicates more.
//   Google closed this API to new customers; existing customers must transition
//   by 2027-01-01. Only a single page is requested.
//
// you: https://you.com/docs/api-reference/search/v1-search.md
//   baseUrl https://ydc-index.io ; POST /v1/search ; X-API-Key header,
//   JSON query/count (1–100); results.web[].url/title/description/snippets/page_age.
// Serper, Alibaba Bailian and Volcengine search are not implemented here;
// do not infer API contracts from unrelated provider examples.
// SerpApi and Google CSE put credentials in the URL. The caller must not log URLs,
// request objects or upstream errors and must only use trusted baseUrl values.

const PROVIDERS = new Set(['serpapi', 'google-cse', 'you']);
function endpoint(baseUrl, path) {
  let u;
  try { u = new URL(baseUrl); } catch { throw new Error('Invalid provider base URL'); }
  if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash) throw new Error('Invalid provider base URL');
  u.pathname = `${u.pathname.replace(/\/$/, '')}${path}`;
  return u;
}
function safeUrl(value) {
  if (typeof value !== 'string') return undefined;
  try {
    const u = new URL(value);
    return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password ? u.href : undefined;
  } catch { return undefined; }
}
function string(value) { return typeof value === 'string' ? value : undefined; }

export async function searchExtra(provider, { baseUrl, query, limit, key, signal, requestJson, requestText, extra } = {}) {
  if (!PROVIDERS.has(provider)) return null;
  if (typeof query !== 'string' || !query.trim() || !Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error('Invalid search arguments');
  if (typeof key !== 'string' || !key.trim()) throw new Error('Provider credential is not configured');
  if (provider === 'google-cse' && (typeof extra?.googleCx !== 'string' || !extra.googleCx.trim())) throw new Error('Google search engine ID is not configured');
  if (typeof requestJson !== 'function') throw new Error('Invalid request transport');
  const u = endpoint(baseUrl, provider === 'serpapi' ? '/search' : provider === 'you' ? '/v1/search' : '/customsearch/v1');
  let options;
  if (provider === 'you') {
    options = { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-API-Key': key }, body: JSON.stringify({ query, count: limit }), redirect: 'error' };
  } else {
    u.searchParams.set('q', query);
    if (provider === 'serpapi') {
      u.searchParams.set('api_key', key); u.searchParams.set('engine', 'google'); u.searchParams.set('output', 'json');
    } else {
      u.searchParams.set('key', key); u.searchParams.set('cx', extra.googleCx); u.searchParams.set('num', String(Math.min(limit, 10)));
    }
    options = { method: 'GET', headers: { Accept: 'application/json' }, redirect: 'error' };
  }
  let data;
  try { data = await requestJson(u, options, signal); }
  catch (error) {
    if (signal?.aborted || error?.name === 'AbortError') throw new DOMException('Aborted', 'AbortError');
    throw new Error('Provider request failed');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid provider response');
  if (data.error) throw new Error('Provider returned an error');
  if (provider === 'you' && data.results !== undefined && (!data.results || typeof data.results !== 'object' || Array.isArray(data.results))) throw new Error('Invalid provider response');
  let rows = provider === 'serpapi' ? data.organic_results : provider === 'you' ? data.results?.web : data.items;
  if (rows === undefined && (provider === 'you' || (provider === 'serpapi' ? data.search_information : data.searchInformation))) rows = [];
  if (!Array.isArray(rows)) throw new Error('Invalid provider response');
  const sources = [];
  for (const row of rows) {
    const url = safeUrl(provider === 'you' ? row?.url : row?.link);
    if (url) sources.push(provider === 'you'
      ? { url, title: string(row.title), snippet: string(row.description) || (Array.isArray(row.snippets) ? row.snippets.filter(s => typeof s === 'string').join(' ') || undefined : undefined), publishedAt: string(row.page_age) }
      : { url, title: string(row.title), snippet: string(row.snippet), publishedAt: string(row.date) });
  }
  const more = provider === 'serpapi' ? !!data.serpapi_pagination?.next : provider === 'google-cse' && Array.isArray(data.queries?.nextPage) && data.queries.nextPage.length > 0;
  return { sources: sources.slice(0, limit), truncated: sources.length > limit || more };
}

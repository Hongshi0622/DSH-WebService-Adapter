// Transport, endpoint policy, timeouts, response-size bounds and redirect handling
// belong to the injected requestJson implementation and its caller.
function endpoint(baseUrl, path) {
  const url = new URL(baseUrl);
  url.pathname = `${url.pathname.replace(/\/$/, '')}${path}`;
  return url;
}

function safeUrl(value) {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return undefined;
    return url.href;
  } catch { return undefined; }
}

function text(value) { return typeof value === 'string' ? value : undefined; }

function abstract(index) {
  if (!index || typeof index !== 'object' || Array.isArray(index)) return undefined;
  const words = [];
  for (const [word, positions] of Object.entries(index)) {
    if (!Array.isArray(positions)) continue;
    for (const position of positions) {
      if (Number.isSafeInteger(position) && position >= 0) words.push([position, word]);
    }
  }
  words.sort((a, b) => a[0] - b[0]);
  return words.length ? words.map(([, word]) => word).join(' ') : undefined;
}

function result(rows, limit, map, extra = false) {
  const found = [];
  for (const row of rows) {
    const item = map(row);
    const url = safeUrl(item.url);
    if (!url) continue;
    found.push({ url, title: text(item.title), snippet: text(item.snippet), publishedAt: text(item.publishedAt) });
  }
  return { sources: found.slice(0, limit), truncated: found.length > limit || extra };
}

/** Search one supported provider, or return null for an unrecognized provider. */
export async function searchFree(provider, { baseUrl, query, limit, key, signal, requestJson } = {}) {
  if (!['searxng', 'openalex', 'semantic-scholar'].includes(provider)) return null;
  if (typeof query !== 'string' || !query.trim() || !Number.isInteger(limit) || limit < 1 || limit > 100 || typeof requestJson !== 'function') throw new Error('Invalid search arguments');
  const paths = { searxng: '/search', openalex: '/works', 'semantic-scholar': '/graph/v1/paper/search' };
  const url = endpoint(baseUrl, paths[provider]);
  const headers = { Accept: 'application/json' };
  if (provider === 'searxng') {
    url.searchParams.set('q', query);
    url.searchParams.set('format', 'json');
  } else if (provider === 'openalex') {
    url.searchParams.set('search', query);
    url.searchParams.set('per_page', String(limit));
    if (key) headers.Authorization = `Bearer ${key}`;
  } else {
    url.searchParams.set('query', query);
    url.searchParams.set('limit', String(limit));
    url.searchParams.set('fields', 'url,title,abstract,publicationDate');
    if (key) headers['x-api-key'] = key;
  }
  const data = await requestJson(url, { method: 'GET', headers }, signal);
  const rows = provider === 'semantic-scholar' ? data?.data : data?.results;
  if (!Array.isArray(rows)) throw new Error('Invalid provider response');
  if (provider === 'searxng') return result(rows, limit, r => ({ url: r?.url, title: r?.title, snippet: r?.content, publishedAt: r?.publishedDate }));
  if (provider === 'openalex') {
    const extra = data?.meta?.timed_out === true || (Number.isFinite(data?.meta?.count) && data.meta.count > rows.length);
    return result(rows, limit, r => ({ url: safeUrl(r?.doi) || r?.id, title: r?.title ?? r?.display_name, snippet: abstract(r?.abstract_inverted_index), publishedAt: r?.publication_date }), extra);
  }
  const extra = Number.isFinite(data?.total) && data.total > rows.length;
  return result(rows, limit, r => ({ url: r?.url, title: r?.title, snippet: r?.abstract, publishedAt: r?.publicationDate }), extra);
}

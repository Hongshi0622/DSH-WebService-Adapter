// Network policy, timeouts, redirect handling and response size limits belong to requestJson.
const PATH = '/v2/ai_search/web_search';

/** Search Baidu AI Search, or return null for an unrecognized provider. */
export async function searchBaidu(provider, { baseUrl, query, limit, key, signal, requestJson } = {}) {
  if (provider !== 'baidu') return null;
  if (typeof query !== 'string' || !query.trim() || !Number.isInteger(limit) || limit < 1 || limit > 100 || typeof requestJson !== 'function') throw new Error('Invalid search arguments');
  // The documentation counts a Chinese character as two; conservatively count
  // every non-ASCII code point as two to avoid silent provider-side truncation.
  let length = 0;
  for (const char of query) length += char.codePointAt(0) <= 0x7f ? 1 : 2;
  if (length > 72) throw new Error('Search query exceeds the provider length limit');
  // RFC 6750 bearer-token characters prevent whitespace and header injection.
  if (typeof key !== 'string' || !/^[A-Za-z0-9._~+\/-]+=*$/.test(key)) throw new Error('Invalid provider credential');
  let url;
  try {
    url = new URL(baseUrl);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new Error();
    url.pathname = `${url.pathname.replace(/\/$/, '')}${PATH}`;
  } catch { throw new Error('Invalid provider base URL'); }
  const data = await requestJson(url, {
    method: 'POST',
    headers: { Accept: 'application/json', Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: query }], search_source: 'baidu_search_v2', edition: 'standard', resource_type_filter: [{ type: 'web', top_k: Math.min(limit, 50) }] }),
  }, signal);
  if (!Array.isArray(data?.references)) throw new Error('Invalid provider response');
  const sources = [];
  for (const row of data.references) {
    let target;
    try {
      target = new URL(row?.url);
      if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password) continue;
    } catch { continue; }
    sources.push({ url: target.href, title: typeof row.title === 'string' ? row.title : undefined, snippet: typeof row.snippet === 'string' ? row.snippet : typeof row.content === 'string' ? row.content : undefined, publishedAt: typeof row.date === 'string' ? row.date : undefined });
  }
  return { sources: sources.slice(0, limit), truncated: sources.length > limit };
}

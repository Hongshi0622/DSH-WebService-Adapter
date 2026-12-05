// The caller owns transport timeouts, response-size limits and HTTP status checks.
// The configured HTTPS base URL is trusted; redirects must not carry credentials.
const PATHS = { zhihu: '/api/v1/content/zhihu_search', 'zhihu-global': '/api/v1/content/global_search' };

function endpoint(baseUrl, path) {
  let url;
  try { url = new URL(baseUrl); } catch { throw new Error('Invalid provider base URL'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new Error('Invalid provider base URL');
  url.pathname = `${url.pathname.replace(/\/$/, '')}${path}`;
  return url;
}
function safeUrl(value) {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : undefined;
  } catch { return undefined; }
}
function text(value) { return typeof value === 'string' ? value : undefined; }
function date(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return undefined;
  const d = new Date(value * 1000);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}
function abort(signal) { if (signal?.aborted) throw new DOMException('Aborted', 'AbortError'); }

/** Search Zhihu or its global index, returning null for other providers. */
export async function searchZhihu(provider, { baseUrl, query, limit, key, signal, requestJson } = {}) {
  if (!Object.hasOwn(PATHS, provider)) return null;
  if (typeof query !== 'string' || !query.trim() || !Number.isInteger(limit) || limit < 1 || limit > 100 || typeof requestJson !== 'function') throw new Error('Invalid search arguments');
  if (typeof key !== 'string' || !key || /[\s\x00-\x1f\x7f]/.test(key)) throw new Error('Provider credential is not configured or invalid');
  const url = endpoint(baseUrl, PATHS[provider]);
  url.searchParams.set('Query', query);
  url.searchParams.set('Count', String(Math.min(limit, provider === 'zhihu' ? 10 : 20)));
  abort(signal);
  let data;
  try {
    data = await requestJson(url, { method: 'GET', redirect: 'error', headers: {
      Accept: 'application/json', 'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`, 'X-Request-Timestamp': String(Math.floor(Date.now() / 1000)),
    } }, signal);
  } catch (error) {
    if (signal?.aborted || error?.name === 'AbortError') throw new DOMException('Aborted', 'AbortError');
    // Preserve only a safe HTTP status; upstream messages may contain secrets.
    if (/^Provider HTTP [1-5]\d\d$/.test(error?.message || '')) throw new Error(error.message);
    throw new Error('Provider request failed');
  }
  abort(signal);
  if (typeof data?.Code !== 'number' || !Number.isInteger(data.Code)) throw new Error('Invalid provider response');
  if (data.Code !== 0) throw new Error(`Provider returned an error (Code ${data.Code})`);
  if (!Array.isArray(data?.Data?.Items)) throw new Error('Invalid provider response');
  const found = [];
  for (const item of data.Data.Items) {
    const resultUrl = safeUrl(item?.Url);
    if (!resultUrl) continue;
    found.push({ url: resultUrl, title: text(item.Title), snippet: text(item.ContentText), publishedAt: date(item.EditTime) });
  }
  return { sources: found.slice(0, limit), truncated: found.length > limit || data.Data.HasMore === true };
}

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchCommercial, fetchCommercial } from './providers-commercial.js';

const key = 'test-secret-123';
const signal = new AbortController().signal;
const scenarios = [
  ['jina', 'https://s.jina.ai', '/a%20%26%20b', 'Authorization', { data: [{ url: 'https://example.org/a', title: 'A', content: 'S' }] }],
  ['exa', 'https://api.exa.ai', '/search', 'x-api-key', { results: [{ url: 'https://example.org/a', title: 'A', highlights: ['S'] }] }],
  ['tavily', 'https://api.tavily.com', '/search', 'Authorization', { results: [{ url: 'https://example.org/a', title: 'A', content: 'S' }] }],
  ['firecrawl', 'https://api.firecrawl.dev', '/v2/search', 'Authorization', { success: true, data: { web: [{ url: 'https://example.org/a', title: 'A', description: 'S' }] } }],
  ['brave', 'https://api.search.brave.com', '/res/v1/web/search', 'X-Subscription-Token', { web: { results: [{ url: 'https://example.org/a', title: 'A', description: 'S' }] } }],
  ['perplexity', 'https://api.perplexity.ai', '/search', 'Authorization', { results: [{ url: 'https://example.org/a', title: 'A', snippet: 'S' }] }],
  ['parallel', 'https://api.parallel.ai', '/v1/search', 'x-api-key', { results: [{ url: 'https://example.org/a', title: 'A', excerpts: ['S'] }] }],
];
for (const [provider, baseUrl, path, header, response] of scenarios) {
  test(`${provider} search protocol`, async () => {
    let calls = 0;
    const result = await searchCommercial(provider, { baseUrl, query: 'a & b', limit: 2, key, signal, requestJson: async (url, options, actualSignal) => {
      calls++; assert.equal(url.pathname, path); assert.equal(url.origin, new URL(baseUrl).origin); assert.equal(actualSignal, signal);
      assert.ok(options.headers[header].endsWith(key)); assert.equal(options.redirect, 'error'); assert.ok(!url.href.includes(key));
      if (options.method === 'POST') { const body = JSON.parse(options.body); assert.ok(!options.body.includes(key));
        if (provider === 'parallel') assert.deepEqual(body.search_queries, ['a & b']);
        else assert.equal(body.query, 'a & b');
      } else if (provider === 'brave') assert.equal(url.searchParams.get('q'), 'a & b');
      return response;
    } });
    assert.equal(calls, 1); assert.equal(result.sources[0].snippet, 'S'); assert.equal(result.sources[0].url, 'https://example.org/a'); assert.equal(result.truncated, false);
  });
}
const fetches = [
  ['exa', 'https://api.exa.ai', '/contents', { results: [{ text: 'page' }] }],
  ['tavily', 'https://api.tavily.com', '/extract', { results: [{ raw_content: 'page' }], failed_results: [] }],
  ['firecrawl', 'https://api.firecrawl.dev', '/v2/scrape', { success: true, data: { markdown: 'page' } }],
  ['parallel', 'https://api.parallel.ai', '/v1/extract', { results: [{ full_content: 'page' }], errors: [] }],
];
for (const [provider, baseUrl, path, response] of fetches) test(`${provider} fetch protocol`, async () => {
  const result = await fetchCommercial(provider, { baseUrl, url: 'https://example.org/a', key, signal, requestJson: async (u, o, s) => {
    assert.equal(u.pathname, path); assert.equal(s, signal); assert.equal(o.redirect, 'error'); assert.equal(o.method, 'POST'); assert.ok(!u.href.includes(key));
    const body = JSON.parse(o.body); assert.ok(!o.body.includes(key));
    assert.equal(body.url ?? body.urls[0], 'https://example.org/a');
    if (provider === 'parallel') assert.equal(body.advanced_settings.full_content, true);
    return response;
  } });
  assert.equal(result.body.content, 'page'); assert.equal(result.url, 'https://example.org/a'); assert.equal(result.truncated, false);
});
test('Jina reader POST preserves target fragment without forwarding key', async () => {
  const result = await fetchCommercial('jina', { baseUrl: 'https://r.jina.ai', url: 'https://example.org/#/a', key, requestText: async (u, o) => {
    assert.equal(u.origin, 'https://r.jina.ai'); assert.equal(o.method, 'POST'); assert.equal(new URLSearchParams(o.body).get('url'), 'https://example.org/#/a'); assert.ok(!o.body.includes(key)); assert.equal(o.headers.Authorization, `Bearer ${key}`); return 'page';
  } }); assert.equal(result.body.content, 'page');
});
test('unsupported operations return null', async () => {
  assert.equal(await searchCommercial('serper'), null); assert.equal(await searchCommercial('unknown'), null); assert.equal(await fetchCommercial('brave'), null);
});
test('reject bad responses, unsafe URLs, and do not disclose transport errors', async () => {
  await assert.rejects(searchCommercial('exa', { baseUrl: 'http://example.org', query: 'q', limit: 1, key }), /base URL/);
  await assert.rejects(fetchCommercial('exa', { baseUrl: 'https://api.exa.ai', url: 'https://user:pass@example.org', key }), /fetch URL/);
  await assert.rejects(searchCommercial('exa', { baseUrl: 'https://api.exa.ai', query: 'q', limit: 1, key, requestJson: async () => { throw Error(key); } }), e => e.message === 'Provider request failed');
  await assert.rejects(fetchCommercial('tavily', { baseUrl: 'https://api.tavily.com', url: 'https://example.org', key, requestJson: async () => ({ results: [], failed_results: [{}] }) }), /Invalid provider response/);
  await assert.rejects(searchCommercial('firecrawl', { baseUrl: 'https://api.firecrawl.dev', query: 'q', limit: 1, key, requestJson: async () => ({ success: false }) }), /Provider returned an error/);
});
test('filter invalid URLs and enforce output limits', async () => {
  const result = await searchCommercial('exa', { baseUrl: 'https://api.exa.ai', query: 'q', limit: 1, key, requestJson: async () => ({ results: [{ url: 'javascript:bad' }, { url: 'https://a.test' }, { url: 'https://b.test' }] }) });
  assert.equal(result.sources.length, 1); assert.equal(result.truncated, true);
  const page = await fetchCommercial('jina', { baseUrl: 'https://r.jina.ai', url: 'https://example.org', requestText: async () => 'a'.repeat(100001) });
  assert.equal(page.body.content.length, 100000); assert.equal(page.truncated, true);
});

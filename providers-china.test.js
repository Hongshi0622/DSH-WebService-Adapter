import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchChina, fetchChina } from './providers-china.js';

const signal = new AbortController().signal;
const bases = { zhipu: 'https://open.bigmodel.cn', kimi: 'https://api.moonshot.cn', tinyfish: 'https://api.search.tinyfish.ai' };
const fetchBases = { ...bases, tinyfish: 'https://api.fetch.tinyfish.ai' };
function mock(response, verify) { return async (url, options, actualSignal) => { assert.equal(actualSignal, signal); verify(url, options); return response; }; }

for (const provider of Object.keys(bases)) {
  test(`${provider}: search request and normalized response`, async () => {
    const rows = provider === 'zhipu' ? [{ link: 'https://example.com/a', title: 'A', content: 'C', publish_date: '2025' }, { link: 'javascript:bad' }, { link: 'https://example.com/b' }] : [{ url: 'https://example.com/a', title: 'A', snippet: 'C', date: '2025' }, { url: 'https://u:p@example.com/' }, { url: 'https://example.com/b' }];
    const response = provider === 'zhipu' ? { search_result: rows } : provider === 'kimi' ? { search_results: rows } : { results: rows };
    const result = await searchChina(provider, { baseUrl: bases[provider], query: '中文 & abc', limit: 1, key: 'secret', signal, requestJson: mock(response, (url, options) => {
      assert.equal(url.origin, new URL(bases[provider]).origin);
      if (provider === 'tinyfish') { assert.equal(url.searchParams.get('query'), '中文 & abc'); assert.equal(options.method, 'GET'); assert.equal(options.headers['X-API-Key'], 'secret'); }
      else { assert.equal(options.headers.Authorization, 'Bearer secret'); assert.equal(options.method, 'POST'); assert.equal(options.headers['Content-Type'], 'application/json'); assert.equal(url.pathname, provider === 'zhipu' ? '/api/paas/v4/web_search' : '/v1/tools/search'); assert.deepEqual(JSON.parse(options.body), provider === 'zhipu' ? { search_query: '中文 & abc', search_engine: 'search_std', search_intent: false, count: 1 } : { text_query: '中文 & abc', limit: 1 }); }
    }) });
    assert.deepEqual(result, { sources: [{ url: 'https://example.com/a', title: 'A', snippet: 'C', publishedAt: '2025' }], truncated: true });
  });
  test(`${provider}: fetch request and response`, async () => {
    const response = provider === 'zhipu' ? { reader_result: { content: 'hello', url: 'https://example.com/' } } : provider === 'kimi' ? { markdown: 'hello', url: 'https://example.com/' } : { results: [{ url: 'https://example.com/', final_url: 'https://example.com/final', text: 'hello' }], errors: [] };
    const result = await fetchChina(provider, { baseUrl: fetchBases[provider], url: 'https://example.com', key: 'secret', signal, requestJson: mock(response, (url, options) => {
      assert.equal(url.origin, new URL(fetchBases[provider]).origin); assert.equal(options.method, 'POST');
      assert.equal(url.pathname, provider === 'zhipu' ? '/api/paas/v4/reader' : provider === 'kimi' ? '/v1/tools/fetch' : '/');
      assert.deepEqual(JSON.parse(options.body), provider === 'tinyfish' ? { urls: ['https://example.com/'], format: 'markdown' } : { url: 'https://example.com/' });
      assert.equal(provider === 'tinyfish' ? options.headers['X-API-Key'] : options.headers.Authorization, provider === 'tinyfish' ? 'secret' : 'Bearer secret');
    }) });
    assert.deepEqual(result, { url: provider === 'tinyfish' ? 'https://example.com/final' : 'https://example.com/', statusCode: 200, body: { kind: 'text', content: 'hello' }, truncated: false });
  });
  test(`${provider}: invalid responses and request failures propagate`, async () => {
    const common = { baseUrl: bases[provider], query: 'x', limit: 1, key: 'k', requestJson: async () => ({}) };
    await assert.rejects(searchChina(provider, common), /Invalid provider response/);
    await assert.rejects(fetchChina(provider, { ...common, url: 'https://example.com' }), /Invalid provider response/);
    const failure = new Error('transport failed');
    await assert.rejects(searchChina(provider, { ...common, requestJson: async () => { throw failure; } }), e => e === failure);
  });
}

test('unsupported providers return null without accessing options', async () => {
  assert.equal(await searchChina('unsupported'), null);
  assert.equal(await fetchChina('unsupported'), null);
});
test('input validation, invalid bases, empty credentials and target URLs', async () => {
  const common = { baseUrl: bases.kimi, query: 'ok', limit: 2, key: 'k', requestJson: async () => ({ search_results: [] }) };
  for (const changes of [{ query: ' ' }, { limit: 0 }, { limit: 1.5 }, { requestJson: null }, { key: '' }, { baseUrl: 'http://example.com' }, { baseUrl: 'https://u:p@example.com' }, { baseUrl: 'https://example.com/?q=1' }]) await assert.rejects(searchChina('kimi', { ...common, ...changes }));
  for (const url of ['javascript:foo', 'https://u:p@example.com', 'not a url']) await assert.rejects(fetchChina('kimi', { ...common, url }), /Invalid fetch URL/);
});
test('service limits are clamped and valid empty results are returned', async () => {
  for (const [provider, field, max, response] of [['kimi', 'limit', 20, { search_results: [] }], ['zhipu', 'count', 50, { search_result: [] }]]) {
    assert.deepEqual(await searchChina(provider, { baseUrl: bases[provider], query: 'x', limit: 100, key: 'k', requestJson: async (_url, options) => { assert.equal(JSON.parse(options.body)[field], max); return response; } }), { sources: [], truncated: false });
  }
});
test('fetch rejects per-URL errors and invalid or unsafe responses', async () => {
  const common = { baseUrl: fetchBases.tinyfish, url: 'https://example.com', key: 'k' };
  await assert.rejects(fetchChina('tinyfish', { ...common, requestJson: async () => ({ results: [], errors: [{ error: 'timeout' }] }) }), /failed to fetch/);
  await assert.rejects(fetchChina('tinyfish', { ...common, requestJson: async () => ({ results: [{ text: 'x', final_url: 'javascript:bad' }], errors: [] }) }), /Invalid fetch URL/);
});
test('fetch bounds returned content', async () => {
  const result = await fetchChina('kimi', { baseUrl: bases.kimi, url: 'https://example.com', key: 'k', requestJson: async () => ({ markdown: 'x'.repeat(100001) }) });
  assert.equal(result.body.content.length, 100000); assert.equal(result.truncated, true);
});

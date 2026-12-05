import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchBaidu } from './providers-baidu.js';

const signal = new AbortController().signal;
const common = { baseUrl: 'https://qianfan.baidubce.com', query: '百度 query', limit: 1, key: 'secret', signal };

test('official request and normalized references', async () => {
  const result = await searchBaidu('baidu', { ...common, requestJson: async (url, options, actualSignal) => {
    assert.equal(url.href, 'https://qianfan.baidubce.com/v2/ai_search/web_search');
    assert.equal(actualSignal, signal);
    assert.equal(options.method, 'POST');
    assert.deepEqual(options.headers, { Accept: 'application/json', Authorization: 'Bearer secret', 'Content-Type': 'application/json' });
    assert.deepEqual(JSON.parse(options.body), { messages: [{ role: 'user', content: '百度 query' }], search_source: 'baidu_search_v2', edition: 'standard', resource_type_filter: [{ type: 'web', top_k: 1 }] });
    return { references: [{ url: 'https://example.org/a', title: 'A', content: 'C', date: '2025' }, { url: 'javascript:bad' }, { url: 'https://u:p@example.org' }, { url: 'http://example.org/b', snippet: 'B' }] };
  } });
  assert.deepEqual(result, { sources: [{ url: 'https://example.org/a', title: 'A', snippet: 'C', publishedAt: '2025' }], truncated: true });
});

test('unsupported provider returns null', async () => {
  assert.equal(await searchBaidu('unsupported'), null);
});

test('web count is capped at 50 and empty results are valid', async () => {
  const result = await searchBaidu('baidu', { ...common, limit: 100, requestJson: async (_url, options) => {
    assert.equal(JSON.parse(options.body).resource_type_filter[0].top_k, 50);
    return { references: [] };
  } });
  assert.deepEqual(result, { sources: [], truncated: false });
});

test('weighted query boundaries are enforced before transport', async () => {
  const requestJson = async () => ({ references: [] });
  for (const query of ['a'.repeat(72), '汉'.repeat(36), '汉'.repeat(35) + 'ab']) await searchBaidu('baidu', { ...common, query, requestJson });
  for (const query of ['a'.repeat(73), '汉'.repeat(36) + 'a', '汉'.repeat(37)]) await assert.rejects(searchBaidu('baidu', { ...common, query, requestJson }), /length limit/);
});

test('bad input, unsafe bases and malformed bearer tokens fail before transport', async () => {
  const requestJson = async () => { throw new Error('unexpected request'); };
  for (const change of [{ query: ' ' }, { limit: 0 }, { limit: 101 }, { limit: 1.1 }, { requestJson: null }, { key: '' }, { key: 'x\r\nX-Evil: y' }, { key: ' x ' }, { baseUrl: 'http://example.org' }, { baseUrl: 'https://u:p@example.org' }, { baseUrl: 'https://example.org/?key=x' }, { baseUrl: 'https://example.org/#x' }]) await assert.rejects(searchBaidu('baidu', { ...common, requestJson, ...change }), error => !error.message.includes('unexpected request'));
});

test('invalid responses rejected and transport failures propagate', async () => {
  await assert.rejects(searchBaidu('baidu', { ...common, requestJson: async () => ({ code: 'error', message: 'failure' }) }), /Invalid provider response/);
  const error = new Error('transport failure');
  await assert.rejects(searchBaidu('baidu', { ...common, requestJson: async () => { throw error; } }), e => e === error);
});

test('snippet takes precedence over content; invalid references are skipped', async () => {
  const result = await searchBaidu('baidu', { ...common, limit: 2, requestJson: async () => ({ references: [null, {}, { url: 'https://example.org', snippet: 'snippet', content: 'content' }] }) });
  assert.deepEqual(result, { sources: [{ url: 'https://example.org/', title: undefined, snippet: 'snippet', publishedAt: undefined }], truncated: false });
});

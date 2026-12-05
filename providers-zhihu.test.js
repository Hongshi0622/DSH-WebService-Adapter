import test from 'node:test';
import assert from 'node:assert/strict';
import { searchZhihu } from './providers-zhihu.js';

const base = { baseUrl: 'https://developer.zhihu.com', query: 'RAG & 测试', limit: 5, key: 'secret', requestJson: async () => ({ Code: 0, Data: { Items: [] } }) };
const item = { Title: '标题', ContentText: '摘要 <em>RAG</em>', Url: 'https://zhuanlan.zhihu.com/p/123?utm_source=example', EditTime: 1710000000 };

test('official search contracts, headers, parameters and mapping', async () => {
  for (const [provider, path, max] of [['zhihu', 'zhihu_search', 10], ['zhihu-global', 'global_search', 20]]) {
    let observed;
    const before = Math.floor(Date.now() / 1000);
    const result = await searchZhihu(provider, { ...base, limit: 50, requestJson: async (...args) => {
      observed = args;
      return { Code: 0, Message: 'success', Data: { HasMore: false, Items: [item] } };
    } });
    const [url, options] = observed;
    assert.equal(url.origin, 'https://developer.zhihu.com');
    assert.equal(url.pathname, `/api/v1/content/${path}`);
    assert.equal(url.searchParams.get('Query'), base.query);
    assert.equal(url.searchParams.get('Count'), String(max));
    assert.equal(options.method, 'GET');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers.Authorization, 'Bearer secret');
    assert.equal(options.headers['Content-Type'], 'application/json');
    assert.ok(Number(options.headers['X-Request-Timestamp']) >= before && Number(options.headers['X-Request-Timestamp']) <= Math.floor(Date.now() / 1000));
    assert.deepEqual(result, { sources: [{ url: item.Url, title: item.Title, snippet: item.ContentText, publishedAt: '2024-03-09T16:00:00.000Z' }], truncated: false });
  }
});

test('requested count, result limits, invalid result links and HasMore', async () => {
  let count;
  const result = await searchZhihu('zhihu-global', { ...base, limit: 1, requestJson: async u => {
    count = u.searchParams.get('Count');
    return { Code: 0, Data: { HasMore: true, Items: [{ Url: 'javascript:alert(1)' }, { Url: 'https://u:p@example.com/' }, item, { ...item, Url: 'https://www.zhihu.com/answer/42' }] } };
  } });
  assert.equal(count, '1');
  assert.equal(result.sources.length, 1);
  assert.equal(result.truncated, true);
  assert.deepEqual(await searchZhihu('zhihu', { ...base, requestJson: async () => ({ Code: 0, Data: { Items: [] } }) }), { sources: [], truncated: false });
});

test('rejects malformed response and nonzero Code without exposing messages', async () => {
  for (const response of [{}, { Code: 200, Message: 'secret', Data: { Items: [] } }, { Code: '0', Data: { Items: [] } }, { Code: 0, Data: { Items: {} } }]) {
    await assert.rejects(searchZhihu('zhihu', { ...base, requestJson: async () => response }), e => !e.message.includes('secret'));
  }
});

test('validates input, credentials and HTTPS base URLs', async () => {
  assert.equal(await searchZhihu('unknown'), null);
  for (const changes of [{ key: '' }, { key: 'secret\r\nX: bad' }, { query: '  ' }, { limit: 0 }, { limit: 101 }, { limit: 1.5 }, { baseUrl: 'http://example.com' }, { baseUrl: 'https://user:pass@example.com' }, { baseUrl: 'https://example.com/?q=x' }, { baseUrl: 'https://example.com/#x' }]) {
    await assert.rejects(searchZhihu('zhihu', { ...base, ...changes }));
  }
});

test('HTTP errors, transport failures and cancellation are safe', async () => {
  await assert.rejects(searchZhihu('zhihu', { ...base, requestJson: async () => { throw new Error('Provider HTTP 429'); } }), /Provider HTTP 429/);
  await assert.rejects(searchZhihu('zhihu', { ...base, requestJson: async () => { throw new Error('secret'); } }), /^Error: Provider request failed$/);
  const controller = new AbortController(); controller.abort();
  let called = false;
  await assert.rejects(searchZhihu('zhihu', { ...base, signal: controller.signal, requestJson: async () => { called = true; } }), { name: 'AbortError' });
  assert.equal(called, false);
  const mid = new AbortController();
  await assert.rejects(searchZhihu('zhihu', { ...base, signal: mid.signal, requestJson: async (_u, _o, signal) => { assert.equal(signal, mid.signal); mid.abort(); return { Code: 0, Data: { Items: [] } }; } }), { name: 'AbortError' });
});

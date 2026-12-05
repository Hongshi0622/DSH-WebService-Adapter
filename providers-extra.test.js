import test from 'node:test';
import assert from 'node:assert/strict';
import { searchExtra } from './providers-extra.js';

const row = { link: 'https://example.com/a', title: 'A', snippet: 'Summary', date: '2025-01-01' };
const common = { query: '中文 & test', limit: 2, key: 'secret', signal: new AbortController().signal };

test('SerpApi request, mappings, filtering, pagination and signal', async () => {
  let calls = 0;
  const result = await searchExtra('serpapi', { ...common, baseUrl: 'https://serpapi.com', requestJson: async (url, options, signal) => {
    calls++;
    assert.equal(url.origin + url.pathname, 'https://serpapi.com/search');
    assert.deepEqual(Object.fromEntries(url.searchParams), { q: common.query, api_key: 'secret', engine: 'google', output: 'json' });
    assert.deepEqual(options, { method: 'GET', headers: { Accept: 'application/json' }, redirect: 'error' });
    assert.equal(signal, common.signal);
    return { organic_results: [row, { link: 'javascript:alert(1)' }, { link: 'https://user:pw@example.com' }], serpapi_pagination: { next: 'next' } };
  } });
  assert.equal(calls, 1);
  assert.deepEqual(result, { sources: [{ url: row.link, title: 'A', snippet: 'Summary', publishedAt: row.date }], truncated: true });
});

test('Google CSE uses separate extra.googleCx and caps num', async () => {
  const result = await searchExtra('google-cse', { ...common, limit: 50, baseUrl: 'https://customsearch.googleapis.com', extra: { googleCx: 'cx-id' }, requestJson: async (url, options) => {
    assert.equal(url.origin + url.pathname, 'https://customsearch.googleapis.com/customsearch/v1');
    assert.deepEqual(Object.fromEntries(url.searchParams), { q: common.query, key: 'secret', cx: 'cx-id', num: '10' });
    assert.equal(options.method, 'GET');
    return { items: [row], queries: { nextPage: [{ startIndex: 11 }] } };
  } });
  assert.equal(result.sources[0].url, row.link);
  assert.equal(result.truncated, true);
});

test('local limit, no results and unknown provider', async () => {
  const opts = { ...common, limit: 1, baseUrl: 'https://serpapi.com', requestJson: async () => ({ organic_results: [row, { ...row, link: 'http://example.com/b' }] }) };
  assert.equal((await searchExtra('serpapi', opts)).truncated, true);
  assert.deepEqual(await searchExtra('serpapi', { ...opts, requestJson: async () => ({ search_information: {} }) }), { sources: [], truncated: false });
  assert.deepEqual(await searchExtra('google-cse', { ...opts, extra: { googleCx: 'x' }, requestJson: async () => ({ searchInformation: {} }) }), { sources: [], truncated: false });
  assert.equal(await searchExtra('unknown'), null);
});

test('You.com POST request, mapping, filtering and local limit', async () => {
  const result = await searchExtra('you', { ...common, limit: 1, baseUrl: 'https://ydc-index.io', requestJson: async (url, options, signal) => {
    assert.equal(url.href, 'https://ydc-index.io/v1/search');
    assert.deepEqual(options, { method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-API-Key': 'secret' }, body: JSON.stringify({ query: common.query, count: 1 }), redirect: 'error' });
    assert.equal(signal, common.signal);
    return { results: { web: [
      { url: 'https://example.com/a', title: 'A', description: 'Summary', page_age: '2025-01-01' },
      { url: 'javascript:alert(1)' }, { url: 'https://user:pw@example.com' },
      { url: 'https://example.com/b', snippets: ['First', 'Second'] },
    ] } };
  } });
  assert.deepEqual(result, { sources: [{ url: row.link, title: 'A', snippet: 'Summary', publishedAt: row.date }], truncated: true });
  const opts = { ...common, baseUrl: 'https://ydc-index.io', requestJson: async () => ({ results: { web: [{ url: 'https://example.com/b', description: '', snippets: ['First', 'Second'] }] } }) };
  assert.deepEqual((await searchExtra('you', opts)).sources[0], { url: 'https://example.com/b', title: undefined, snippet: 'First Second', publishedAt: undefined });
  assert.deepEqual(await searchExtra('you', { ...opts, requestJson: async () => ({ results: {} }) }), { sources: [], truncated: false });
  assert.deepEqual(await searchExtra('you', { ...opts, requestJson: async () => ({}) }), { sources: [], truncated: false });
});

test('You.com limits and failures are handled without leaking credentials', async () => {
  const opts = { ...common, baseUrl: 'https://ydc-index.io', requestJson: async (_url, options) => {
    assert.equal(JSON.parse(options.body).count, 100);
    return { results: { web: [] } };
  } };
  await searchExtra('you', { ...opts, limit: 100 });
  for (const limit of [0, 101, 1.5]) await assert.rejects(searchExtra('you', { ...opts, limit }), /arguments/);
  await assert.rejects(searchExtra('you', { ...opts, key: '' }), /credential/);
  await assert.rejects(searchExtra('you', { ...opts, requestJson: async () => ({ results: { web: {} } }) }), /Invalid provider response/);
  await assert.rejects(searchExtra('you', { ...opts, requestJson: async () => ({ results: null }) }), /Invalid provider response/);
  await assert.rejects(searchExtra('you', { ...opts, requestJson: async () => ({ error: 'secret' }) }), { message: 'Provider returned an error' });
  await assert.rejects(searchExtra('you', { ...opts, requestJson: async () => { throw new Error('secret'); } }), { message: 'Provider request failed' });
  await assert.rejects(searchExtra('you', { ...opts, requestJson: async () => { throw new DOMException('secret', 'AbortError'); } }), { name: 'AbortError', message: 'Aborted' });
});

test('invalid configuration, response and errors are rejected safely', async () => {
  const opts = { ...common, baseUrl: 'https://serpapi.com', requestJson: async () => ({}) };
  await assert.rejects(searchExtra('serpapi', { ...opts, key: '' }), /credential/);
  await assert.rejects(searchExtra('google-cse', opts), /engine ID/);
  await assert.rejects(searchExtra('serpapi', { ...opts, limit: 0 }), /arguments/);
  await assert.rejects(searchExtra('serpapi', { ...opts, baseUrl: 'http://localhost' }), /base URL/);
  await assert.rejects(searchExtra('serpapi', { ...opts, baseUrl: 'https://u:p@example.com' }), /base URL/);
  await assert.rejects(searchExtra('serpapi', opts), /response/);
  await assert.rejects(searchExtra('serpapi', { ...opts, requestJson: async () => ({ error: 'secret' }) }), /Provider returned an error/);
  await assert.rejects(searchExtra('serpapi', { ...opts, requestJson: async () => { throw new Error('secret'); } }), { message: 'Provider request failed' });
  await assert.rejects(searchExtra('serpapi', { ...opts, requestJson: async () => { throw new DOMException('secret', 'AbortError'); } }), { name: 'AbortError', message: 'Aborted' });
});

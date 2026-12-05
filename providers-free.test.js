import test from 'node:test';
import assert from 'node:assert/strict';
import { searchFree } from './providers-free.js';

function mock(data) {
  const calls = [];
  return { calls, requestJson: async (...args) => { calls.push(args); return data; } };
}
const signal = new AbortController().signal;
const args = (requestJson, extra = {}) => ({ baseUrl: 'https://example.test/prefix/', query: 'a & b', limit: 2, signal, requestJson, ...extra });

test('unknown provider returns null without requesting or validating arguments', async () => {
  assert.equal(await searchFree('other'), null);
});

test('SearXNG permits HTTP and applies local limit and URL safety', async () => {
  const m = mock({ results: [
    { url: 'https://one.test/', title: 'One', content: 'description', publishedDate: '2024-01-01' },
    { url: 'javascript:alert(1)' }, { url: 'http://two.test/' }, { url: 'https://three.test/' },
  ] });
  const out = await searchFree('searxng', args(m.requestJson, { baseUrl: 'http://localhost:8080/base/' }));
  assert.equal(m.calls[0][0].href, 'http://localhost:8080/base/search?q=a+%26+b&format=json');
  assert.equal(m.calls[0][2], signal);
  assert.deepEqual(out, { sources: [
    { url: 'https://one.test/', title: 'One', snippet: 'description', publishedAt: '2024-01-01' },
    { url: 'http://two.test/', title: undefined, snippet: undefined, publishedAt: undefined },
  ], truncated: true });
});

test('OpenAlex uses bearer identity and reconstructs repeated words', async () => {
  const m = mock({ meta: { count: 3 }, results: [
    { doi: 'https://doi.org/10.1/x', id: 'https://openalex.org/W1', title: 'Paper', publication_date: '2022-02-01', abstract_inverted_index: { world: [1], hello: [0, 2] } },
    { id: 'https://openalex.org/W2', display_name: 'No abstract', abstract_inverted_index: null },
  ] });
  const out = await searchFree('openalex', args(m.requestJson, { key: 'secret' }));
  const [url, options, passedSignal] = m.calls[0];
  assert.equal(url.pathname, '/prefix/works');
  assert.equal(url.searchParams.get('search'), 'a & b');
  assert.equal(url.searchParams.get('per_page'), '2');
  assert.equal(url.searchParams.has('api_key'), false);
  assert.equal(options.headers.Authorization, 'Bearer secret');
  assert.equal(passedSignal, signal);
  assert.equal(out.sources[0].snippet, 'hello world hello');
  assert.equal(out.sources[1].snippet, undefined);
  assert.equal(out.sources[1].url, 'https://openalex.org/W2');
  assert.equal(out.truncated, true);
});

test('OpenAlex no key is allowed and timed out results are truncated', async () => {
  const m = mock({ results: [], meta: { count: 0, timed_out: true } });
  assert.equal((await searchFree('openalex', args(m.requestJson))).truncated, true);
  assert.equal(m.calls[0][1].headers.Authorization, undefined);
});

test('Semantic Scholar fields and optional key', async () => {
  const m = mock({ total: 1, data: [{ url: 'https://semanticscholar.org/paper/1', title: 'Title', abstract: null, publicationDate: '2020-01-01' }] });
  const out = await searchFree('semantic-scholar', args(m.requestJson, { key: 'key' }));
  const [url, options, passedSignal] = m.calls[0];
  assert.equal(url.pathname, '/prefix/graph/v1/paper/search');
  assert.equal(url.searchParams.get('query'), 'a & b');
  assert.equal(url.searchParams.get('limit'), '2');
  assert.equal(url.searchParams.get('fields'), 'url,title,abstract,publicationDate');
  assert.equal(options.headers['x-api-key'], 'key');
  assert.equal(passedSignal, signal);
  assert.deepEqual(out, { sources: [{ url: 'https://semanticscholar.org/paper/1', title: 'Title', snippet: undefined, publishedAt: '2020-01-01' }], truncated: false });
  const noKey = mock({ total: 0, data: [] });
  await searchFree('semantic-scholar', args(noKey.requestJson));
  assert.equal(noKey.calls[0][1].headers['x-api-key'], undefined);
});

test('invalid responses, transport errors, and aborts propagate', async () => {
  await assert.rejects(searchFree('openalex', args(mock({ error: 'denied' }).requestJson)), /Invalid provider response/);
  const controller = new AbortController(); controller.abort();
  const requestJson = async (_url, _options, passed) => { passed.throwIfAborted(); };
  await assert.rejects(searchFree('searxng', args(requestJson, { signal: controller.signal })), { name: 'AbortError' });
  await assert.rejects(searchFree('semantic-scholar', args(async () => { throw new Error('network'); })), /network/);
  await assert.rejects(searchFree('searxng', args(mock({ results: [] }).requestJson, { limit: 0 })), /Invalid search arguments/);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchCommercial, searchCommercial } from './providers-commercial.js';
import { fetchChina, searchChina } from './providers-china.js';

test('Firecrawl returns the target status when supplied', async () => {
  const result = await fetchCommercial('firecrawl', { baseUrl: 'https://api.firecrawl.dev', url: 'https://example.com', key: 'key', requestJson: async () => ({ success: true, data: { markdown: 'page', metadata: { statusCode: 404 } } }) });
  assert.equal(result.statusCode, 404);
});
test('TinyFish preserves per-target HTTP failure status', async () => {
  const result = await fetchChina('tinyfish', { baseUrl: 'https://api.fetch.tinyfish.ai', url: 'https://example.com', key: 'key', requestJson: async () => ({ results: [], errors: [{ error: 'page_not_found', status: 404 }] }) });
  assert.equal(result.statusCode, 404);
});
test('providers reject queries longer than upstream limits', async () => {
  await assert.rejects(searchChina('zhipu', { baseUrl: 'https://open.bigmodel.cn', query: 'a'.repeat(71), limit: 1, key: 'key', requestJson: async () => ({}) }), /length limit/);
  await assert.rejects(searchChina('tinyfish', { baseUrl: 'https://api.search.tinyfish.ai', query: 'a'.repeat(2001), limit: 1, key: 'key', requestJson: async () => ({}) }), /length limit/);
  await assert.rejects(searchCommercial('firecrawl', { baseUrl: 'https://api.firecrawl.dev', query: 'a'.repeat(501), limit: 1, key: 'key', requestJson: async () => ({}) }), /length limit/);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { orderAIProviders, requestGroq, runWithProviderFallback } from './aiProviders.js';

test('uses Groq first and does not call Gemini when Groq succeeds', async () => {
  const calls = [];
  const result = await runWithProviderFallback(orderAIProviders({
    gemini: { source: 'gemini', call: async () => { calls.push('gemini'); return 'backup'; } },
    groq: { source: 'groq', call: async () => { calls.push('groq'); return 'answer'; } },
  }));

  assert.equal(result.source, 'groq');
  assert.equal(result.text, 'answer');
  assert.deepEqual(calls, ['groq']);
});

test('falls through to Gemini when Groq fails and reports failures when both fail', async () => {
  const calls = [];
  const result = await runWithProviderFallback(orderAIProviders({
    gemini: { source: 'gemini', call: async () => { calls.push('gemini'); return 'backup answer'; } },
    groq: { source: 'groq', call: async () => { calls.push('groq'); throw new Error('unavailable'); } },
  }));

  assert.equal(result.source, 'gemini');
  assert.equal(result.text, 'backup answer');
  assert.deepEqual(calls, ['groq', 'gemini']);

  const fallback = await runWithProviderFallback(orderAIProviders({
    gemini: { source: 'gemini', call: async () => { throw new Error('Gemini offline'); } },
    groq: { source: 'groq', call: async () => { throw new Error('Groq offline'); } },
  }));
  assert.equal(fallback.source, 'fallback');
  assert.match(fallback.reason, /Groq offline/);
  assert.match(fallback.reason, /Gemini offline/);
});

test('sends Groq chat completions with text and image inputs', async () => {
  let request;
  const text = await requestGroq({
    apiKey: 'test-key',
    model: 'test-model',
    system: 'Be concise.',
    prompt: 'Describe this product.',
    image: { data: 'ZmFrZQ==', mimeType: 'image/png' },
    fetchImpl: async (url, options) => {
      request = { url, options };
      return {
        ok: true,
        json: async () => ({ choices: [{ message: { content: 'A blue shirt.' } }] }),
      };
    },
  });

  assert.equal(text, 'A blue shirt.');
  assert.equal(request.url, 'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(request.options.headers.Authorization, 'Bearer test-key');
  const body = JSON.parse(request.options.body);
  assert.equal(body.model, 'test-model');
  assert.deepEqual(body.messages[0], { role: 'system', content: 'Be concise.' });
  assert.deepEqual(body.messages[1].content[1], {
    type: 'image_url',
    image_url: { url: 'data:image/png;base64,ZmFrZQ==' },
  });
});

test('returns the fallback signal when no providers are configured', async () => {
  const result = await runWithProviderFallback([]);
  assert.equal(result.ok, false);
  assert.equal(result.source, 'fallback');
  assert.equal(result.reason, 'No AI providers are configured');
});

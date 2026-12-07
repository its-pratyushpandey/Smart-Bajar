import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeApiBase, unwrapApiData } from './api.js';

test('normalizeApiBase handles empty, trailing slashes, and existing /api/v1 suffixes', () => {
  assert.equal(normalizeApiBase(''), '/api/v1');
  assert.equal(normalizeApiBase('https://api.smartmall.com'), 'https://api.smartmall.com/api/v1');
  assert.equal(normalizeApiBase('https://api.smartmall.com/'), 'https://api.smartmall.com/api/v1');
  assert.equal(normalizeApiBase('https://api.smartmall.com/api/v1'), 'https://api.smartmall.com/api/v1');
  assert.equal(normalizeApiBase('https://api.smartmall.com/api/v1/'), 'https://api.smartmall.com/api/v1');
});

test('unwrapApiData returns the payload inside a success envelope', () => {
  const payload = { reply: 'Here are some matching products.' };
  assert.equal(unwrapApiData({ success: true, data: payload }), payload);
});

test('unwrapApiData preserves non-envelope responses', () => {
  const payload = { reply: 'Already unwrapped.' };
  assert.equal(unwrapApiData(payload), payload);
  assert.deepEqual(unwrapApiData({ success: false, data: payload }), { success: false, data: payload });
});

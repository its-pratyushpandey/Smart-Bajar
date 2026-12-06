import assert from 'node:assert/strict';
import test from 'node:test';
import { unwrapApiData } from './api.js';

test('unwrapApiData returns the payload inside a success envelope', () => {
  const payload = { reply: 'Here are some matching products.' };
  assert.equal(unwrapApiData({ success: true, data: payload }), payload);
});

test('unwrapApiData preserves non-envelope responses', () => {
  const payload = { reply: 'Already unwrapped.' };
  assert.equal(unwrapApiData(payload), payload);
  assert.deepEqual(unwrapApiData({ success: false, data: payload }), { success: false, data: payload });
});

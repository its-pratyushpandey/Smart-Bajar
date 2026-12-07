import assert from 'node:assert/strict';
import test from 'node:test';
import { isOriginAllowed, validateProductionEnv } from './env.js';

test('validateProductionEnv rejects insecure default JWT secrets in production', () => {
  assert.throws(
    () =>
      validateProductionEnv({
        isProd: true,
        mongoUri: 'mongodb+srv://example.mongodb.net/smart_mall',
        jwt: {
          secret: 'dev_only_insecure_secret_change_me',
          refreshSecret: 'custom-refresh-secret-with-length',
        },
      }),
    /JWT_SECRET/
  );
});

test('validateProductionEnv passes in production with custom secrets and mongoUri', () => {
  assert.doesNotThrow(() =>
    validateProductionEnv({
      isProd: true,
      mongoUri: 'mongodb+srv://example.mongodb.net/smart_mall',
      jwt: {
        secret: 'strong-prod-access-secret-value-123456',
        refreshSecret: 'strong-prod-refresh-secret-value-123456',
      },
    })
  );
});

test('isOriginAllowed handles normalized multi-origin lists and production blocks', () => {
  const prodCfg = {
    isProd: true,
    clientUrls: ['https://smartmall.example.com', 'https://admin.smartmall.example.com'],
  };
  assert.equal(isOriginAllowed('https://smartmall.example.com/', prodCfg), true);
  assert.equal(isOriginAllowed('https://admin.smartmall.example.com', prodCfg), true);
  assert.equal(isOriginAllowed('https://evil.example.com', prodCfg), false);
  assert.equal(isOriginAllowed('https://preview-abc.vercel.app', prodCfg, 'preview-abc.vercel.app'), true);
  assert.equal(isOriginAllowed('https://evil.example.com', prodCfg, 'preview-abc.vercel.app'), false);
  assert.equal(isOriginAllowed(undefined, prodCfg), true);

  const wildcardCfg = {
    isProd: true,
    clientUrls: ['https://*.vercel.app', 'https://smartmall.example.com'],
  };
  assert.equal(
    isOriginAllowed('https://frontend-9wo7tp96e-pratyushs-projects-f95291d2.vercel.app', wildcardCfg),
    true
  );
  assert.equal(isOriginAllowed('https://evil.vercel.app.attacker.com', wildcardCfg), false);
  assert.equal(isOriginAllowed('https://foo.vercel.app@evil.com', wildcardCfg), false);

  const devCfg = { isProd: false, clientUrls: ['https://preview.example.com'] };
  assert.equal(isOriginAllowed('http://localhost:5173/', devCfg), true);
  assert.equal(isOriginAllowed('http://localhost:5174', devCfg), true);
  assert.equal(isOriginAllowed('http://127.0.0.1:5173', devCfg), true);
});

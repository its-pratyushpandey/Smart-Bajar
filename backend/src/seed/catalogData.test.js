import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { CATALOG, CATEGORY_PRODUCTS, DEMO_PRODUCTS, getShopAssets } from './catalogData.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, '../../../frontend/public');

const assertAssetExists = (urlPath) => {
  assert.ok(urlPath.startsWith('/images/'), `Expected /images/ path, got ${urlPath}`);
  assert.equal(urlPath.includes('picsum'), false, `Unexpected picsum URL: ${urlPath}`);
  const diskPath = path.join(publicDir, urlPath.replace(/^\/+/, ''));
  assert.equal(fs.existsSync(diskPath), true, `Missing asset file: ${diskPath}`);
  assert.ok(fs.statSync(diskPath).size > 0, `Empty asset file: ${diskPath}`);
};

test('every catalog and demo product points to an existing local verified image', () => {
  const allProducts = [
    ...DEMO_PRODUCTS,
    ...Object.values(CATALOG).flat(),
    ...Object.values(CATEGORY_PRODUCTS).flat(),
  ];
  assert.ok(allProducts.length >= 80);

  for (const item of allProducts) {
    assert.ok(item.name, 'Product must have a name');
    assert.ok(item.price > 0, `Product ${item.name} must have positive price`);
    assertAssetExists(item.image);
  }
});

test('every shop category has valid logo and cover banner assets on disk', () => {
  for (const category of Object.keys(CATALOG)) {
    const assets = getShopAssets(category);
    assertAssetExists(assets.logo);
    assertAssetExists(assets.coverImage);
  }
});

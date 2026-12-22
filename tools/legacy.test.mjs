// Traces to: L2-001, L2-072
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const legacy = new URL('legacy/', root);

test('the original page loads its scripts, styles and icon from legacy/', () => {
  const html = readFileSync(new URL('index.html', legacy), 'utf8');
  const urls = Array.from(html.matchAll(/<(?:link|script)\b[^>]*\b(?:href|src)="([^"]+)"/gi), m => m[1]);
  for (const suffix of ['.js', '.css', '.svg']) {
    assert.ok(urls.some(url => url.endsWith(suffix)), `Missing ${suffix} in the entry page`);
  }
  for (const path of urls) {
    const url = new URL(path, legacy);
    assert.ok(url.href.startsWith(legacy.href), path);
    assert.ok(statSync(url).isFile(), path);
  }
});

test('the documented paths and hashes match every compiled JavaScript module', () => {
  const inventory = readFileSync(new URL('docs/issues/reference/bundle-inventory.md', root), 'utf8');
  const rows = [...inventory.matchAll(/^([a-f0-9]{64})  (legacy\/assets\/\S+\.js)$/gm)];
  const files = readdirSync(new URL('assets/', legacy)).filter(name => name.endsWith('.js'));
  assert.ok(files.length > 0);
  assert.deepEqual(rows.map(row => row[2]).sort(), files.map(name => `legacy/assets/${name}`).sort());
  for (const [, hash, path] of rows) {
    const bytes = readFileSync(new URL(path, root));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, path);
  }
});

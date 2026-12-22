// Traces to: L2-001, L2-050, L2-066, L2-072
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as three from 'three';
import { libraries } from '../../tools/recovery/libraries.mjs';
import { declarations, source } from '../../tools/recovery/inspect.mjs';

test('vendor symbols resolve to a single pinned revision without starting the game', async () => {
  assert.equal(three.REVISION, '187');
  assert.equal(Object.keys(libraries.three).length, 105);
  for (const [symbol, name] of Object.entries(libraries.three)) {
    const original = declarations.find(d => d.module === 'index' && d.names.includes(symbol));
    assert.ok(original && original.slot <= 824, symbol);
    assert.ok(name in three, name);
    if (original.slot <= 152) {
      const literal = source(original).split('=')[1];
      const value = literal.startsWith('"') ? JSON.parse(literal) : Number(literal);
      assert.equal(three[name], value, name);
    }
  }
  for (const [specifier, record] of Object.entries(libraries)) {
    const shared = await import(specifier);
    for (const name of Object.values(record)) assert.ok(name in shared, specifier + '/' + name);
  }
  assert.equal(typeof globalThis.window, 'undefined');
});

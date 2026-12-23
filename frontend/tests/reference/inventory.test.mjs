// Traces to: L2-001, L2-072
import { strict as assert } from 'node:assert';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { compare, discover } from '../../tools/reference/inventory.mjs';
import { referencePath } from '../../tools/reference/fixture.mjs';

const expected = () => JSON.parse(readFileSync(new URL('../../tools/reference/manifest.json', import.meta.url)));

test('the original export has reproducible files, imports, aliases and decoded workers', () => {
  const first = discover();
  const second = discover();
  assert.deepEqual(first, second);
  assert.deepEqual(compare(expected(), first), []);
  assert.equal(first.files.length, 146);
  const modules = first.files.filter(file => file.path.endsWith('.js'));
  assert.equal(modules.length, 23);
  assert.equal(modules.reduce((sum, file) => sum + file.bytes, 0), 6637795);
  assert.equal(modules.flatMap(file => file.imports).length, 87);
  assert.equal(modules.flatMap(file => file.lazy).length, 12);
  assert.equal(first.maps.length, 0);
  const entry = modules.find(file => file.path.startsWith('assets/index-'));
  assert.equal(entry.exports.$, 'Tz');
  assert.deepEqual(entry.workers.map(w => [w.binding, w.bytes]), [['Ctt', 100492], ['Iyt', 90]]);
  for (const file of modules) {
    for (const target of [...file.imports, ...file.lazy]) {
      assert.ok(first.files.some(candidate => candidate.path === 'assets/' + target.replace(/^\.\//, '')), target);
    }
  }
});

test('a missing venue and a changed worker report their specific locations without touching the source', t => {
  const directory = mkdtempSync(join(tmpdir(), 'rimlight-drift-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  cpSync(referencePath(), directory, { recursive: true });
  const original = expected();
  const missing = original.files.find(f => f.path.startsWith('assets/crown-')).path;
  rmSync(join(directory, missing));
  const entry = original.files.find(f => f.path.startsWith('assets/index-'));
  const path = join(directory, entry.path);
  const copy = readFileSync(path);
  const timer = entry.workers.find(worker => worker.binding === 'Iyt');
  const byte = copy.indexOf('setInterval', timer.offset);
  assert.ok(byte > timer.offset && byte < timer.offset + 110);
  copy[byte] = 'S'.charCodeAt(0);
  writeFileSync(path, copy);
  const errors = compare(original, discover(directory));
  assert.ok(errors.includes('missing ' + missing), errors.join('\n'));
  assert.ok(errors.includes('changed ' + entry.path + '#Iyt'), errors.join('\n'));
  assert.deepEqual(compare(original, discover()), []);
});

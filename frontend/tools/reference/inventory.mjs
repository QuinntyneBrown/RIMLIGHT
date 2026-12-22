// Read-only discovery. Parse code and decode string literals without booting any game script.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parse } from '@babel/parser';
import { getBindingIdentifiers, traverseFast } from '@babel/types';

export const referenceDirectory = fileURLToPath(new URL('../../../legacy/', import.meta.url));
const manifestURL = new URL('manifest.json', import.meta.url);
const tableURL = new URL('declarations.tsv', import.meta.url);
const digest = data => createHash('sha256').update(data).digest('hex');

function filesIn(root, prefix = '') {
  return readdirSync(join(root, prefix), {withFileTypes: true}).flatMap(entry => {
    const path = prefix + entry.name;
    if (entry.isDirectory()) return filesIn(root, path + '/');
    if (!entry.isFile()) throw Error('Unexpected file type at ' + path);
    return [path];
  }).sort();
}

// Babel positions use UTF-16 code units. Inventory and manifest positions count UTF-8 bytes.
export function bytePositions(text) {
  const positions = new Uint32Array(text.length + 1);
  let cursor = 0;
  for (let i = 0; i < text.length; i++) {
    positions[i] = cursor;
    const point = text.codePointAt(i);
    cursor += point < 128 ? 1 : point < 2048 ? 2 : point <= 65535 ? 3 : 4;
    if (point > 65535) positions[++i] = cursor - 4;
  }
  positions[text.length] = cursor;
  return positions;
}

export function units(program) {
  return program.body.flatMap(statement => statement.declarations ?? [statement]);
}

export function moduleId(file) {
  return file.split('/').pop().replace(/-.{8}\.js$/, '');
}

function classify(path) {
  if (path === 'index.html') return 'page and bootstrap';
  if (path === 'licences.txt') return 'notices';
  if (!path.endsWith('.js')) return path.endsWith('.css') ? 'styles' : 'media';
  if (/^(data|acts)$/.test(moduleId(path))) return 'packed movement data';
  if (moduleId(path) === 'index') return 'game, dependencies, workers and build helpers';
  return moduleId(path) === 'base' ? 'shared court rendering' : 'venue or props';
}

function moduleDetails(path, code, table) {
  const {program} = parse(code, { sourceType: 'module', createImportExpressions: true });
  const offsets = bytePositions(code);
  const imports = [], lazy = [], workers = [], aliases = {}, links = {};
  const id = moduleId(path);
  for (const [slot, node] of units(program).entries()) {
    if (node.type === 'ImportDeclaration') {
      imports.push(node.source.value);
      for (const spec of node.specifiers) {
        links[spec.local.name] = [moduleId(node.source.value), spec.imported?.name ?? 'default'];
      }
    }
    if (node.type === 'ExportNamedDeclaration') {
      for (const spec of node.specifiers) aliases[spec.exported.name] = spec.local.name;
    }
    if (id === 'index' && ['Ctt', 'Iyt'].includes(node.id?.name)) {
      const source = node.init.value;
      workers.push({ binding: node.id.name, offset: offsets[node.init.start],
        bytes: Buffer.byteLength(source), sha256: digest(source) });
    }
    const names = node.id ? Object.keys(getBindingIdentifiers(node.id)) : [];
    const kind = node.type === 'VariableDeclarator' ? node.init?.type ?? 'Uninitialized' : node.type;
    table.push([id, slot, names.join(','), kind, offsets[node.start], offsets[node.end]].join('\t'));
  }
  traverseFast(program, node => {
    if (node.type === 'ImportExpression') lazy.push(node.source.value);
  });
  return { imports, lazy, links, exports: aliases, workers };
}

export function discover(root = referenceDirectory, table = []) {
  const maps = [];
  const files = filesIn(root).map(path => {
    const content = readFileSync(join(root, path));
    const file = {path, bytes: content.length, sha256: digest(content), role: classify(path)};
    if (path.endsWith('.map') || (/\.(js|css)$/.test(path) && content.includes('sourceMappingURL='))) maps.push(path);
    if (path.endsWith('.js')) Object.assign(file, moduleDetails(path, content.toString(), table));
    return file;
  });
  const fingerprint = digest(files.map(f => f.path + '\0' + f.sha256 + '\n').join(''));
  return { fingerprint, files, maps };
}

export function compare(before, after) {
  const current = new Map(after.files.map(file => [file.path, file]));
  const errors = [];
  for (const item of before.files) {
    const found = current.get(item.path);
    if (!found) {
      errors.push('missing ' + item.path);
      continue;
    }
    if (JSON.stringify(item) !== JSON.stringify(found)) errors.push('changed ' + item.path);
    for (const worker of item.workers ?? []) {
      if (found.workers?.find(w => w.binding === worker.binding)?.sha256 !== worker.sha256) {
        errors.push('changed ' + item.path + '#' + worker.binding);
      }
    }
    current.delete(item.path);
  }
  for (const name of current.keys()) errors.push('unexpected ' + name);
  return errors;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const table = ['module\tslot\tbindings\tkind\tstart\tend'];
  const discovered = discover(referenceDirectory, table);
  const declarations = table.join('\n') + '\n';
  if (process.argv.includes('--record')) {
    writeFileSync(manifestURL, JSON.stringify(discovered, null, 2) + '\n');
    writeFileSync(tableURL, declarations);
  } else {
    const errors = compare(JSON.parse(readFileSync(manifestURL)), discovered);
    if (readFileSync(tableURL, 'utf8') !== declarations) errors.push('declaration index changed');
    if (errors.length) throw Error(errors.join('\n'));
  }
  console.log(discovered.files.length + ' files, ' + (table.length - 1) + ' units, ' + discovered.fingerprint);
}

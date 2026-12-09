import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { nodeNamesOf, sourceOf } from '../utils/source.ts';
import type { Import, Source } from '../utils/source.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const TYPE_ROOTS = fileURLToPath(new URL('../../node_modules/@types', import.meta.url));

/** The directories that put features together; every other directory with code but core/ is a feature. */
const SHELL = new Set(['tool', 'test']);

/** The adapter: the one directory that may import a module of Node or use a name only Node has. */
const ADAPTER = 'node';

// Each import of one directory that reaches a directory outside the allowed ones, itself among them.
function crossings(imports: Import[], directory: string, allowed: Set<string>) {
  return imports
    .filter(i => i.from === directory)
    .filter(i => i.to !== null && allowed.has(i.to) === false)
    .map(i => `${i.file} imports ${i.spec}`);
}

// Every directory with code that is neither core/, the shell, nor the root files.
function features(source: Source) {
  return source.directories
    .filter(name => SHELL.has(name) === false)
    .filter(name => name !== 'core' && name !== '');
}

function featureCrossings(source: Source) {
  return features(source).flatMap(name => crossings(source.imports, name, new Set(['core', name])));
}

// Each import of a module of Node, such as node:fs or fs, from outside the adapter.
function platformImports(imports: Import[]) {
  return imports
    .filter(i => i.from !== ADAPTER)
    .filter(i => i.spec !== null && isBuiltin(i.spec))
    .map(i => `${i.file} imports ${i.spec}`);
}

// Each import the list does not allow. A module of Node passes here, and the check of Node decides
// where it may stand; a library passes by its name, and no check reads where it enters yet.
function disallowedImports(imports: Import[]) {
  return imports.filter(i => allowed(i) === false).map(i => `${i.file} imports ${i.spec}`);
}

// The list: a node: module, a bare name that reaches a library, a relative path into the own
// directory, and #<directory> into any other, reaching its index.ts. No other spec passes.
function allowed({ from, spec, target, to }: Import) {
  if (spec === null) return false;
  if (target === null) return spec.startsWith('node:') && isBuiltin(spec);
  if (to === null) return isBare(spec);
  if (to === from) return spec.startsWith('.');
  return spec === `#${to}` && target === `${to}/index.ts`;
}

// A bare specifier, as Node names one: no relative or absolute path, no # import and no URL.
const isBare = (spec: string) => /^[./#]/.test(spec) === false && URL.canParse(spec) === false;

// Each directory with code but the root that has no index.ts, which #<directory> resolves to.
function withoutIndex(source: Source, root: string) {
  return source.directories
    .filter(name => name !== '')
    .filter(name => existsSync(join(root, name, 'index.ts')) === false);
}

// A package in a temporary directory, made from a map of paths to file contents.
function tree(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'adx-layout-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

// A package named like adx, whose code breaks every rule once.
const BROKEN = {
  'package.json': JSON.stringify({
    name: '@honeyglass/adx',
    type: 'module',
    exports: { './node': { types: './dist/node/index.d.ts' } },
  }),
  'dist/node/index.d.ts': 'export {};\n',
  'tsconfig.json': JSON.stringify({
    compilerOptions: { module: 'nodenext', noEmit: true, types: ['node'], typeRoots: [TYPE_ROOTS] },
    include: ['index.ts', 'brand-new', 'command', 'core', 'node', 'steps', 'tool'],
  }),
  'index.ts': "export * from './command/read.ts';\nexport * from './unnamed/b.ts';\n",
  'core/answer.ts': "import { read } from '../command/read.ts';\n",
  'core/self.ts': "import '@honeyglass/adx/node';\n",
  'core/env.ts': 'export const home = process.env.HOME;\nexport const max = Math.max(1, 2);\n',
  'core/fs.ts': "export const fs = process.getBuiltinModule('node:fs');\n",
  'command/read.ts': "import { Step } from '../steps/step.ts';\nimport '../core/answer.ts';\n",
  'command/list.mts': "import { Step } from '../steps/step.ts';\n",
  'command/notes.js': "import '../steps/step.ts';\n",
  'brand-new/a.ts': "import { readFile } from 'node:fs/promises';\nimport 'path';\n",
  'node/fs.ts': "import { readFile } from 'node:fs/promises';\nexport const cwd = process.cwd();\n",
  'tool/tool.ts': "import { read } from '../command/read.ts';\nimport '../node/fs.ts';\n",
  'steps/step.ts': "type T = import('../values/source.ts').T;\nawait import(name);\n",
  'unnamed/b.ts': "import '../steps/step.ts';\nexport const argv = process.argv;\n",
};

// A package with the "imports" line, whose code reaches past the doors in each way the list
// refuses, and which has a directory without index.ts.
const BROKEN_DOORS = {
  'package.json': JSON.stringify({
    name: '@honeyglass/adx',
    type: 'module',
    imports: { '#list': './list/paged.ts', '#*': './*/index.ts', '#core/*': './core/*.ts' },
    exports: { './node': { types: './dist/node/index.d.ts' } },
  }),
  'dist/node/index.d.ts': 'export {};\n',
  'tsconfig.json': JSON.stringify({
    compilerOptions: { module: 'nodenext', noEmit: true, types: [] },
    include: ['index.ts', 'core', 'list', 'node', 'steps'],
  }),
  'index.ts': "export * from '#core';\nexport * from './list/paged.ts';\n",
  'core/index.ts': "export * from './answer.ts';\n",
  'core/answer.ts': "import '#core';\nexport const answer = 1;\n",
  'list/index.ts': "export * from './paged.ts';\n",
  'list/linked.ts': "import './link/answer.ts';\n",
  'list/paged.ts': "import '../core/answer.ts';\nimport '#core/answer';\nexport const paged = 1;\n",
  'node/index.ts': "export * from './write.ts';\n",
  'node/write.ts': "import '@honeyglass/adx/node';\n",
  'steps/step.ts': "import '#core';\nimport '#list';\nimport '#nope';\nimport 'nope';\n",
};

const source = sourceOf(ROOT);

test('reads tsconfig.json and every import of the code', () => {
  assert.deepEqual(source.issues, []);
  const unreadable = source.imports.filter(i => i.spec === null).map(i => i.file);
  assert.deepEqual(unreadable, []);
});

test('a feature imports only core/ and itself', () => {
  assert.deepEqual(featureCrossings(source), []);
});

test('core/ imports only core/', () => {
  assert.deepEqual(crossings(source.imports, 'core', new Set(['core'])), []);
});

test('only node/ imports a module of Node', () => {
  assert.deepEqual(platformImports(source.imports), []);
});

test('only node/ uses a name that only Node has', () => {
  assert.deepEqual(nodeNamesOf(ROOT, ADAPTER), []);
});

test('each import is a node: module, a library by its bare name, a path into its own directory, or #<directory>', () => {
  assert.deepEqual(disallowedImports(source.imports), []);
});

test('every directory with code has an index.ts', () => {
  assert.deepEqual(withoutIndex(source, ROOT), []);
});

test('names each import and Node name that crosses a boundary', () => {
  const root = tree(BROKEN);
  const found = sourceOf(root);
  const names = nodeNamesOf(root, ADAPTER);
  rmSync(root, { recursive: true });
  // a new directory counts as a feature, and a .mts file is read while a .js file is not compiled;
  // unnamed/ is read too: include does not name it, but index.ts imports it, so the build compiles it
  assert.deepEqual(features(found), ['brand-new', 'command', 'node', 'steps', 'unnamed']);
  assert.deepEqual(featureCrossings(found), [
    'command/list.mts imports ../steps/step.ts',
    'command/read.ts imports ../steps/step.ts',
    'steps/step.ts imports ../values/source.ts',
    'unnamed/b.ts imports ../steps/step.ts',
  ]);
  assert.deepEqual(crossings(found.imports, 'core', new Set(['core'])), [
    'core/answer.ts imports ../command/read.ts',
    'core/self.ts imports @honeyglass/adx/node',
  ]);
  assert.deepEqual(platformImports(found.imports), [
    'brand-new/a.ts imports node:fs/promises',
    'brand-new/a.ts imports path',
  ]);
  assert.deepEqual(
    found.imports.filter(i => i.spec === null).map(i => i.file),
    ['steps/step.ts'],
  );
  assert.deepEqual(
    names.map(n => `${n.file} uses ${n.name}`),
    [
      'core/env.ts uses process',
      'core/env.ts uses env',
      'core/fs.ts uses process',
      'core/fs.ts uses getBuiltinModule',
      'unnamed/b.ts uses process',
      'unnamed/b.ts uses argv',
    ],
  );
});

test('names each import the list does not allow, and each directory without index.ts', () => {
  const root = tree(BROKEN_DOORS);
  // an absolute path and a link name the temporary root, so they are made once tree() made it
  const absolute = join(root, 'core/answer.ts');
  writeFileSync(join(root, 'list/absolute.ts'), `import '${absolute}';\n`);
  symlinkSync('../core', join(root, 'list/link'));
  const found = sourceOf(root);
  const doorless = withoutIndex(found, root);
  rmSync(root, { recursive: true });
  // the root's door counts too: it reaches list/ past its index.ts; list/linked.ts reaches core/
  // through a link; node/write.ts reaches its own entry through dist/; #list resolves to a file that
  // is no index.ts; #nope and nope reach no file
  assert.deepEqual(disallowedImports(found.imports), [
    'core/answer.ts imports #core',
    'index.ts imports ./list/paged.ts',
    `list/absolute.ts imports ${absolute}`,
    'list/linked.ts imports ./link/answer.ts',
    'list/paged.ts imports ../core/answer.ts',
    'list/paged.ts imports #core/answer',
    'node/write.ts imports @honeyglass/adx/node',
    'steps/step.ts imports #list',
    'steps/step.ts imports #nope',
    'steps/step.ts imports nope',
  ]);
  assert.deepEqual(doorless, ['steps']);
});

test('names a tsconfig.json it cannot read', () => {
  const root = tree({ 'index.ts': 'export {};\n' });
  const found = sourceOf(root);
  rmSync(root, { recursive: true });
  assert.equal(found.issues.length, 1);
  assert.match(found.issues[0] ?? '', /^Cannot read file '.*tsconfig\.json'/);
});

import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { isBuiltin } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, join, relative, sep } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { z } from 'zod';
import {
  decisionsOf,
  diagnosticsOf,
  importsIn,
  nodeNamesOf,
  programOf,
  referenced,
  sourceOf,
} from '../utils/source.ts';
import type { Project, Import, Source } from '../utils/source.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const TYPE_ROOTS = fileURLToPath(new URL('../../node_modules/@types', import.meta.url));

const CLI = 'cli';

const SHELL = new Set([CLI, 'tool', 'kit']);

const BIN = 'bin';

const ADAPTER = 'node';

const COMMON_GLOBALS = [
  'AbortController',
  'AbortSignal',
  'Event',
  'EventTarget',
  'CustomEvent',
  'ErrorEvent',
  'MessageChannel',
  'MessageEvent',
  'MessagePort',
  'PromiseRejectionEvent',
  'DOMException',
  'Headers',
  'Request',
  'Response',
  'FormData',
  'Blob',
  'File',
  'CompressionStream',
  'DecompressionStream',
  'ByteLengthQueuingStrategy',
  'CountQueuingStrategy',
  'ReadableByteStreamController',
  'ReadableStream',
  'ReadableStreamBYOBReader',
  'ReadableStreamBYOBRequest',
  'ReadableStreamDefaultController',
  'ReadableStreamDefaultReader',
  'TransformStream',
  'TransformStreamDefaultController',
  'WritableStream',
  'WritableStreamDefaultController',
  'WritableStreamDefaultWriter',
  'TextDecoder',
  'TextDecoderStream',
  'TextEncoder',
  'TextEncoderStream',
  'URL',
  'URLSearchParams',
  'URLPattern',
  'Crypto',
  'CryptoKey',
  'SubtleCrypto',
  'Performance',
  'WebAssembly.Global',
  'WebAssembly.Instance',
  'WebAssembly.Memory',
  'WebAssembly.Module',
  'WebAssembly.Table',
  'WebAssembly.Tag',
  'WebAssembly.Exception',
  'WebAssembly.CompileError',
  'WebAssembly.LinkError',
  'WebAssembly.RuntimeError',
  'globalThis',
  'atob',
  'btoa',
  'clearTimeout',
  'clearInterval',
  'navigator.userAgent',
  'onerror',
  'onunhandledrejection',
  'onrejectionhandled',
  'queueMicrotask',
  'reportError',
  'self',
  'setTimeout',
  'setInterval',
  'structuredClone',
  'fetch',
  'console',
  'crypto',
  'performance',
  'WebAssembly.compile',
  'WebAssembly.compileStreaming',
  'WebAssembly.instantiate',
  'WebAssembly.instantiateStreaming',
  'WebAssembly.JSTag',
  'WebAssembly.validate',
];

const OTHER_MODULES = ['.js', '.mjs', '.cjs', '.mts', '.cts'];

const MOCKS = 'mocks';

const PROTO = 'proto';

const Named = z.record(z.string(), z.string()).default({});
const Manifest = z.object({ name: z.string(), dependencies: Named, peerDependencies: Named });

const DIST = 'dist';

const INTERNALS = 'tests/internals/';

const JOBS = 15;

const FIXED = new Set(['index', 'issues', 'limits']);

const CODE = { file: 'core/code.ts', name: 'code' };

const LITERALS = new Set([
  ts.SyntaxKind.NumericLiteral,
  ts.SyntaxKind.BigIntLiteral,
  ts.SyntaxKind.StringLiteral,
  ts.SyntaxKind.NoSubstitutionTemplateLiteral,
  ts.SyntaxKind.RegularExpressionLiteral,
  ts.SyntaxKind.TrueKeyword,
  ts.SyntaxKind.FalseKeyword,
  ts.SyntaxKind.NullKeyword,
]);

const READ_ONLY_GLOBALS = new Set(['Infinity', 'NaN', 'undefined']);

const MATH = [
  'E',
  'LN10',
  'LN2',
  'LOG10E',
  'LOG2E',
  'PI',
  'SQRT1_2',
  'SQRT2',
  'abs',
  'acos',
  'acosh',
  'asin',
  'asinh',
  'atan',
  'atan2',
  'atanh',
  'cbrt',
  'ceil',
  'clz32',
  'cos',
  'cosh',
  'exp',
  'expm1',
  'floor',
  'fround',
  'hypot',
  'imul',
  'log',
  'log10',
  'log1p',
  'log2',
  'max',
  'min',
  'pow',
  'round',
  'sign',
  'sin',
  'sinh',
  'sqrt',
  'tan',
  'tanh',
  'trunc',
];

const PURE = new Set([
  'new Date',
  'new Map',
  'new Set',
  'Date.UTC',
  'Number.MAX_SAFE_INTEGER',
  'Object.freeze',
  'String.raw',
  'globalThis.undefined',
  ...MATH.map(member => `Math.${member}`),
]);

const MUTATING = new Set([
  'add',
  'delete',
  'clear',
  'set',
  'push',
  'pop',
  'shift',
  'unshift',
  'splice',
  'sort',
  'reverse',
  'fill',
  'copyWithin',
]);

const LIBRARY_PARTS = new Map([
  ['zod', 'schema'],
  ['rxjs', 'rxjs'],
]);

type Door = { library: string; spec: string; names: string[] };

// The doors that hand a library on to an author. Only the person adds to this list.
const LIBRARY_DOORS = new Map<string, Door>([
  [
    'utils/index.ts',
    { library: '@honeyglass/utils', spec: '@honeyglass/utils/ts', names: ['RefusalError'] },
  ],
  ['zod/index.ts', { library: 'zod', spec: 'zod', names: ['z'] }],
]);

const PASSING = new Set([
  ts.SyntaxKind.AmpersandAmpersandToken,
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.QuestionQuestionToken,
  ts.SyntaxKind.CommaToken,
]);

const TYPE_DEPTH = 12;

const UNDECIDED =
  ts.TypeFlags.Any |
  ts.TypeFlags.Unknown |
  ts.TypeFlags.Conditional |
  ts.TypeFlags.IndexedAccess |
  ts.TypeFlags.Substitution |
  ts.TypeFlags.Index;

const UTILS = '@honeyglass/utils/ts';

const BASE_CLASSES = [{ library: '@honeyglass/utils', name: 'RefusalError' }];

function crossings(imports: Import[], directory: string, allowed: Set<string>) {
  return imports
    .filter(i => i.from === directory)
    .filter(i => i.to !== null && allowed.has(i.to) === false)
    .map(i => `${i.file} imports ${i.spec}`);
}

function codeDirectories(source: Source) {
  return source.directories.filter(name => name !== '' && name !== BIN);
}

function features(source: Source) {
  return codeDirectories(source)
    .filter(name => SHELL.has(name) === false)
    .filter(name => name !== 'core');
}

function featureCrossings(source: Source) {
  return features(source).flatMap(name => crossings(source.imports, name, new Set(['core', name])));
}

function platformImports(imports: Import[]) {
  return imports
    .filter(i => i.from !== ADAPTER)
    .filter(i => i.spec !== null && isBuiltin(i.spec))
    .map(i => `${i.file} imports ${i.spec}`);
}

function disallowedImports(imports: Import[]) {
  return imports.filter(i => allowed(i) === false).map(i => `${i.file} imports ${i.spec}`);
}

function allowed({ from, spec, target, to }: Import) {
  if (spec === null) return false;
  if (target === null) return spec.startsWith('node:') && isBuiltin(spec);
  if (to === null) return isBare(spec);
  if (to === from) return spec.startsWith('.');
  return spec === `#${to}` && target === `${to}/index.ts`;
}

function binImports(imports: Import[]) {
  return imports
    .filter(i => i.from === BIN && i.spec !== `#${CLI}`)
    .map(i => `${i.file} imports ${i.spec}`);
}

function cliImports(imports: Import[]) {
  return imports
    .filter(i => i.to === CLI && i.from !== CLI && i.from !== BIN)
    .map(i => `${i.file} imports ${i.spec}`);
}

const isBare = (spec: string) => /^[./#]/.test(spec) === false && URL.canParse(spec) === false;

function testFilesOf(root: string) {
  return ['tests', MOCKS]
    .filter(directory => existsSync(join(root, directory)))
    .flatMap(directory => filesOf(root, directory))
    .filter(file => file.endsWith('.ts'))
    .sort();
}

function disallowedTestImports(imports: Import[], code: string[]) {
  return imports
    .filter(i => allowedInTests(i, code) === false)
    .map(i => `${i.file} imports ${i.spec}`);
}

function allowedInTests({ file, from, spec, target, to }: Import, code: string[]) {
  if (spec === null) return false;
  if (target === null) return spec.startsWith('node:') && isBuiltin(spec);
  if (isBare(spec)) return to === null || to === DIST;
  if (spec.startsWith('#')) return spec === `#${to}` && target === `${to}/index.ts`;
  if (spec.startsWith('.') === false || to === null) return false;
  if (to === from || to === MOCKS || to === DIST) return true;
  return file.startsWith(INTERNALS) && code.includes(to);
}

const exampleFilesOf = (root: string) =>
  filesOf(root, PROTO)
    .filter(file => file.endsWith('.ts'))
    .sort();

// An allow-list: a node: module, and a package that package.json names as a dependency or a peer,
// since a tool that installs adx gets no dev dependency; only a change there adds one. The file a
// package's import reaches must lie in that package. proto/ may also import a file of dist/ by
// adx's own name and a file of proto/ by a path, but nothing by #. The paths and # imports of the
// code pass here, since `allowed` is the one place that answers them.
function unnamedPackages(imports: Import[], root: string) {
  const text = readFileSync(join(root, 'package.json'), 'utf8');
  const { name, dependencies, peerDependencies } = Manifest.parse(JSON.parse(text));
  const named = new Set(Object.keys({ ...dependencies, ...peerDependencies }));
  return imports
    .filter(({ from, spec, target, to }) => {
      if (spec === null) return true;
      if (spec.startsWith('node:')) return isBuiltin(spec) === false;
      if (/^[.#]/.test(spec) && from !== PROTO) return false;
      if (target === null) return true;
      if (spec.startsWith('.')) return to !== PROTO;
      const library = libraryOf(spec);
      if (from === PROTO && library === name) return to !== DIST;
      return named.has(library) === false || installedIn(root, library, target) === false;
    })
    .map(i => `${i.file} imports ${i.spec}`);
}

function installedIn(root: string, library: string, target: string) {
  const directory = join(root, 'node_modules', library);
  if (existsSync(directory) === false) return false;
  return target.startsWith(`${fileOf(realpathSync(root), realpathSync(directory))}/`);
}

function withoutIndex(source: Source, root: string) {
  return codeDirectories(source).filter(name => existsSync(join(root, name, 'index.ts')) === false);
}

function tooManyJobs(source: Source, root: string) {
  return codeDirectories(source)
    .map(name => ({ name, jobs: jobsOf(root, name) }))
    .filter(directory => directory.jobs.length > JOBS)
    .map(directory => `${directory.name}/ holds ${directory.jobs.length} jobs`);
}

function jobsOf(root: string, directory: string) {
  const names = filesOf(root, directory).map(path => path.slice(directory.length + 1));
  const counted = names.filter(name => {
    const file = basename(name);
    return file !== 'README.md' && file.startsWith('.') === false;
  });
  const jobs = new Set(counted.map(name => name.split('.')[0] ?? ''));
  return [...jobs].filter(job => FIXED.has(job) === false);
}

function partsNamedAsJobs(source: Source, root: string) {
  return codeDirectories(source)
    .flatMap(name => filesOf(root, name))
    .filter(namedAsJob)
    .map(path => ({ path, importers: importersOf(source.imports, path) }))
    .filter(({ path, importers }) => partOf(path, importers))
    .map(({ path, importers }) => `${path} is imported only by ${importers.join(', ')}`);
}

function namedAsJob(path: string) {
  const [job, extension, ...rest] = basename(path).split('.');
  return extension === 'ts' && rest.length === 0 && FIXED.has(job ?? '') === false;
}

function importersOf(imports: Import[], path: string) {
  return [...new Set(imports.filter(i => i.target === path).map(i => i.file))];
}

function partOf(path: string, importers: string[]) {
  const [importer] = importers;
  const beside = importer !== undefined && directoryOf(importer) === directoryOf(path);
  return importers.length === 1 && beside && basename(importer) !== 'index.ts';
}

function unreadModules(root: string) {
  return filesOf(root, '')
    .filter(file => OTHER_MODULES.some(kind => file.endsWith(kind)))
    .sort();
}

function filesOf(root: string, directory: string): string[] {
  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap(entry => {
    const path = directory === '' ? entry.name : `${directory}/${entry.name}`;
    if (entry.isDirectory() === false) return [path];
    return skipped(path, entry.name) ? [] : filesOf(root, path);
  });
}

const skipped = (path: string, name: string) =>
  path === 'dist' || name === 'node_modules' || name === '.git';

const fileOf = (root: string, path: string) => relative(root, path).split(sep).join('/');

const directoryOf = (path: string) => (path.includes('/') ? (path.split('/')[0] ?? '') : '');

function strayConstants(program: ts.Program, files: string[], root: string) {
  const context = { program, changed: changedOf(program, files) };
  return files
    .map(path => ({ path, file: fileOf(root, path) }))
    .filter(({ file }) => ['', BIN].includes(directoryOf(file)) === false)
    .filter(({ file }) => ['limits.ts', 'issues.ts'].includes(basename(file)) === false)
    .flatMap(({ path, file }) => constantsOf(context, path).map(name => `${file} ${name}`));
}

function strayCodes(code: Project, root: string) {
  const declaring = exportOf(code, join(root, CODE.file), CODE.name);
  if (declaring === undefined) return [];
  return code.files.flatMap(path => {
    const file = fileOf(root, path);
    return nodesOf(code.program.getSourceFile(path))
      .filter(node => usesValue(code, node, declaring))
      .map(node => ({ node, call: callOf(node) }))
      .filter(({ call }) => call === undefined || inIssues(file) === false || enclosed(call))
      .map(({ node, call }) => `${file} ${(call ?? referenceOf(node)).getText()}`);
  });
}

function exportOf(code: Project, path: string, name: string) {
  const symbol = exportsOf(code, path).find(found => found.name === name);
  return symbol === undefined ? undefined : aliasedOf(code.program, symbol);
}

function exportsOf(code: Project, path: string) {
  const checker = code.program.getTypeChecker();
  const source = code.program.getSourceFile(path);
  const module = source === undefined ? undefined : checker.getSymbolAtLocation(source);
  return module === undefined ? [] : checker.getExportsOfModule(module);
}

function usesValue(code: Project, node: ts.Node, symbol: ts.Symbol) {
  const name =
    ts.isIdentifier(node) ||
    (ts.isStringLiteral(node) && ts.isElementAccessExpression(node.parent));
  if (name === false || passedOn(node) || typed(node, node.getSourceFile())) return false;
  const checker = code.program.getTypeChecker();
  const found = ts.isShorthandPropertyAssignment(node.parent)
    ? valueSymbolOf(checker, node)
    : referenced(checker, node, node.text);
  const target = found === undefined ? undefined : aliasedOf(code.program, found);
  const declared = (target?.declarations ?? []).some(d => ts.getNameOfDeclaration(d) === node);
  return target === symbol && declared === false;
}

function passedOn(node: ts.Node) {
  const exported = ts.isExportAssignment(node.parent) && node.parent.expression === node;
  const declaration = ts.findAncestor(
    node,
    found =>
      ts.isImportDeclaration(found) ||
      ts.isImportEqualsDeclaration(found) ||
      ts.isExportDeclaration(found),
  );
  return exported || declaration !== undefined;
}

function referenceOf(node: ts.Node): ts.Node {
  const parent = node.parent;
  const member =
    (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
    (ts.isElementAccessExpression(parent) && parent.argumentExpression === node);
  return member ? parent : node;
}

function callOf(node: ts.Node) {
  const reference = referenceOf(node);
  const call = reference.parent;
  return ts.isCallExpression(call) && call.expression === reference ? call : undefined;
}

const enclosed = (call: ts.Node) =>
  ts.findAncestor(call.parent, node => ts.isFunctionLike(node) || ts.isClassLike(node)) !==
  undefined;

function inIssues(file: string) {
  const directory = directoryOf(file);
  return ['', BIN].includes(directory) === false && file === `${directory}/issues.ts`;
}

type Context = { program: ts.Program; changed: Set<ts.Node> };

function constantsOf(context: Context, path: string) {
  const source = context.program.getSourceFile(path);
  return (source?.statements ?? [])
    .flatMap(statement => bindingsOf(statement))
    .filter(binding => moduleConstant(context, binding, new Set()))
    .map(binding => (ts.isExportAssignment(binding) ? 'default' : binding.name.getText(source)));
}

function bindingsOf(
  statement: ts.Statement,
): (ts.VariableDeclaration | ts.ExportAssignment | ts.EnumDeclaration)[] {
  if (ts.isVariableStatement(statement)) return [...statement.declarationList.declarations];
  if (ts.isExportAssignment(statement) && statement.isExportEquals !== true) return [statement];
  if (ts.isEnumDeclaration(statement)) return [statement];
  return [];
}

function moduleConstant(context: Context, node: ts.Node, seen: Set<ts.Node>): boolean {
  if (seen.has(node) || own(context.program, node) === false) return false;
  if (declarationsIn(node).some(declaration => context.changed.has(declaration))) return false;
  const next = new Set(seen).add(node);
  if (ts.isExportAssignment(node)) return madeOfConstants(context, node.expression, next);
  if (ts.isEnumDeclaration(node)) {
    const members = node.members.every(member => moduleConstant(context, member, next));
    return ts.isSourceFile(node.parent) && members;
  }
  if (ts.isEnumMember(node)) {
    const value = node.initializer;
    const fixed = value === undefined || madeOfConstants(context, value, next);
    return ts.isSourceFile(node.parent.parent) && fixed;
  }
  if (ts.isVariableDeclaration(node) === false || node.initializer === undefined) return false;
  const list = node.parent;
  const topLevel = ts.isVariableStatement(list.parent) && ts.isSourceFile(list.parent.parent);
  const using = (list.flags & ts.NodeFlags.Using) !== 0;
  if (topLevel === false || using) return false;
  return madeOfConstants(context, node.initializer, next);
}

function own(program: ts.Program, node: ts.Node) {
  const source = node.getSourceFile();
  const library = program.isSourceFileFromExternalLibrary(source);
  return source.isDeclarationFile === false && library === false;
}

function declarationsIn(node: ts.Node): ts.Node[] {
  if (ts.isVariableDeclaration(node) === false || ts.isIdentifier(node.name)) return [node];
  return namesIn(node.name).map(name => name.parent);
}

function namesIn(name: ts.BindingName): ts.Identifier[] {
  if (ts.isIdentifier(name)) return [name];
  return name.elements.flatMap(element =>
    ts.isOmittedExpression(element) ? [] : namesIn(element.name),
  );
}

function changedOf(program: ts.Program, files: string[]) {
  const checker = program.getTypeChecker();
  const changes = files
    .flatMap(path => nodesOf(program.getSourceFile(path)))
    .flatMap(node => (ts.isIdentifier(node) ? changedBy(program, checker, node) : []));
  return new Set<ts.Node>(changes);
}

function changedBy(program: ts.Program, checker: ts.TypeChecker, node: ts.Identifier) {
  if (written(node)) return declarationsOf(program, valueSymbolOf(checker, node));
  const top = memberTop(node);
  if (top === node || throughMember(top) === false) return [];
  const first = memberOf(node.parent);
  const namespace = moduleOf(program, node) && first !== undefined;
  const changed = namespace
    ? checker.getSymbolAtLocation(first)
    : checker.getSymbolAtLocation(node);
  return declarationsOf(program, changed);
}

function declarationsOf(program: ts.Program, symbol: ts.Symbol | undefined): ts.Node[] {
  return symbol === undefined ? [] : (aliasedOf(program, symbol).declarations ?? []);
}

function memberTop(node: ts.Node): ts.Node {
  const parent = node.parent;
  const member = ts.isPropertyAccessExpression(parent) || ts.isElementAccessExpression(parent);
  return member && parent.expression === node ? memberTop(parent) : node;
}

function memberOf(node: ts.Node) {
  if (ts.isPropertyAccessExpression(node)) return node.name;
  const named = ts.isElementAccessExpression(node) && ts.isStringLiteral(node.argumentExpression);
  return named ? node.argumentExpression : undefined;
}

function throughMember(top: ts.Node) {
  const parent = top.parent;
  if (written(top) || ts.isDeleteExpression(parent)) return true;
  const method = memberOf(top)?.text ?? '';
  return ts.isCallExpression(parent) && parent.expression === top && MUTATING.has(method);
}

function valueSymbolOf(checker: ts.TypeChecker, node: ts.Node) {
  const shorthand = ts.isShorthandPropertyAssignment(node.parent) && node.parent.name === node;
  if (shorthand) return checker.getShorthandAssignmentValueSymbol(node.parent);
  return checker.getSymbolAtLocation(node);
}

function written(node: ts.Node): boolean {
  const parent = node.parent;
  if (ts.isBinaryExpression(parent)) {
    return parent.left === node && assignment(parent.operatorToken.kind);
  }
  if (ts.isPrefixUnaryExpression(parent) || ts.isPostfixUnaryExpression(parent)) {
    const step = parent.operator;
    return step === ts.SyntaxKind.PlusPlusToken || step === ts.SyntaxKind.MinusMinusToken;
  }
  if (ts.isForInStatement(parent) || ts.isForOfStatement(parent)) {
    return parent.initializer === node;
  }
  if (ts.isPropertyAssignment(parent)) return parent.initializer === node && written(parent);
  return destructuring(parent) && written(parent);
}

function destructuring(node: ts.Node) {
  const list = ts.isArrayLiteralExpression(node) || ts.isObjectLiteralExpression(node);
  const spread = ts.isSpreadElement(node) || ts.isSpreadAssignment(node);
  return (
    list || spread || ts.isShorthandPropertyAssignment(node) || ts.isParenthesizedExpression(node)
  );
}

const assignment = (kind: ts.SyntaxKind) =>
  kind >= ts.SyntaxKind.FirstAssignment && kind <= ts.SyntaxKind.LastAssignment;

function madeOfConstants(context: Context, node: ts.Node, seen: Set<ts.Node>): boolean {
  const made = (part: ts.Node) => madeOfConstants(context, part, seen);
  const checker = context.program.getTypeChecker();
  if (LITERALS.has(node.kind) || readOnlyGlobal(context.program, node)) return true;
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) return made(node.expression);
  if (ts.isSatisfiesExpression(node) || ts.isNonNullExpression(node)) return made(node.expression);
  if (ts.isTypeAssertionExpression(node)) return made(node.expression);
  if (ts.isTypeOfExpression(node) || ts.isVoidExpression(node)) return made(node.expression);
  if (ts.isTaggedTemplateExpression(node)) {
    return PURE.has(builtInOf(context.program, node.tag) ?? '') && made(node.template);
  }
  if (ts.isSpreadElement(node) || ts.isSpreadAssignment(node)) return made(node.expression);
  if (ts.isPrefixUnaryExpression(node)) return made(node.operand);
  if (ts.isBinaryExpression(node)) {
    return assignment(node.operatorToken.kind) === false && made(node.left) && made(node.right);
  }
  if (ts.isConditionalExpression(node)) {
    return [node.condition, node.whenTrue, node.whenFalse].every(made);
  }
  if (ts.isTemplateExpression(node)) return node.templateSpans.every(span => made(span.expression));
  if (ts.isArrayLiteralExpression(node)) return node.elements.every(made);
  if (ts.isObjectLiteralExpression(node)) return node.properties.every(made);
  if (ts.isPropertyAssignment(node)) {
    const key = ts.isComputedPropertyName(node.name) ? made(node.name.expression) : true;
    return key && made(node.initializer);
  }
  if (ts.isShorthandPropertyAssignment(node)) {
    return declaredConstant(context, checker.getShorthandAssignmentValueSymbol(node), seen);
  }
  if (ts.isElementAccessExpression(node)) {
    return made(node.expression) && made(node.argumentExpression);
  }
  if (ts.isCallExpression(node) || ts.isNewExpression(node)) return pureCall(context, node, seen);
  if (ts.isPropertyAccessExpression(node)) return memberConstant(context, node, seen);
  if (ts.isIdentifier(node)) {
    return declaredConstant(context, checker.getSymbolAtLocation(node), seen);
  }
  return false;
}

function readOnlyGlobal(program: ts.Program, node: ts.Node) {
  if (ts.isIdentifier(node) === false || READ_ONLY_GLOBALS.has(node.text) === false) return false;
  const declarations = program.getTypeChecker().getSymbolAtLocation(node)?.declarations ?? [];
  return declarations.every(d => program.isSourceFileDefaultLibrary(d.getSourceFile()));
}

function pureCall(
  context: Context,
  node: ts.CallExpression | ts.NewExpression,
  seen: Set<ts.Node>,
) {
  const name = builtInOf(context.program, node.expression);
  const key = ts.isNewExpression(node) ? `new ${name}` : name;
  const values = node.arguments ?? [];
  const given = values.length > 0 && values.every(value => madeOfConstants(context, value, seen));
  return name !== undefined && PURE.has(key ?? '') && given;
}

function memberConstant(context: Context, node: ts.PropertyAccessExpression, seen: Set<ts.Node>) {
  const { program } = context;
  if (madeOfConstants(context, node.expression, seen)) return true;
  if (PURE.has(builtInOf(program, node) ?? '')) return true;
  const member = program.getTypeChecker().getSymbolAtLocation(node.name);
  const enumMember = ((member?.flags ?? 0) & ts.SymbolFlags.EnumMember) !== 0;
  const declared = moduleOf(program, node.expression) || enumMember;
  return declared && declaredConstant(context, member, seen);
}

function builtInOf(program: ts.Program, node: ts.Expression): string | undefined {
  if (ts.isIdentifier(node)) return global(program, node) ? node.text : undefined;
  if (ts.isPropertyAccessExpression(node) === false) return undefined;
  const object = builtInOf(program, node.expression);
  return object === undefined ? undefined : `${object}.${node.name.text}`;
}

function global(program: ts.Program, node: ts.Identifier) {
  const symbol = program.getTypeChecker().getSymbolAtLocation(node);
  const declarations = symbol?.declarations ?? [];
  if (symbol !== undefined && declarations.length === 0) return true;
  const lib = declarations.some(d => program.isSourceFileDefaultLibrary(d.getSourceFile()));
  return lib && declarations.every(d => d.getSourceFile().isDeclarationFile);
}

function moduleOf(program: ts.Program, node: ts.Expression) {
  const symbol = ts.isIdentifier(node)
    ? program.getTypeChecker().getSymbolAtLocation(node)
    : undefined;
  const target = symbol === undefined ? undefined : aliasedOf(program, symbol);
  return target !== undefined && (target.flags & ts.SymbolFlags.Module) !== 0;
}

function declaredConstant(context: Context, symbol: ts.Symbol | undefined, seen: Set<ts.Node>) {
  const declarations = declarationsOf(context.program, symbol);
  const [declaration] = declarations;
  if (declarations.length !== 1 || declaration === undefined) return false;
  return moduleConstant(context, declaration, seen);
}

function aliasedOf(program: ts.Program, symbol: ts.Symbol) {
  const alias = (symbol.flags & ts.SymbolFlags.Alias) !== 0;
  return alias ? program.getTypeChecker().getAliasedSymbol(symbol) : symbol;
}

function libraryOf(spec: string) {
  const parts = spec.split('/');
  return (spec.startsWith('@') ? parts.slice(0, 2) : parts.slice(0, 1)).join('/');
}

function libraryImports(imports: Import[]) {
  return imports.filter(i => i.spec !== null && i.target !== null && i.to === null);
}

function sharedLibraries(imports: Import[]) {
  const counted = libraryImports(imports).filter(i => exception(i) === false);
  const groups = Map.groupBy(counted, i => `${i.from}/ imports ${libraryOf(i.spec ?? '')} in`);
  return [...groups]
    .map(([group, found]) => ({ group, files: [...new Set(found.map(i => basename(i.file)))] }))
    .filter(({ files }) => files.length > 1)
    .map(({ group, files }) => `${group} ${files.join(', ')}`);
}

function exception(i: Import) {
  const schema = libraryOf(i.spec ?? '') === 'zod' && i.file.endsWith('.schema.ts');
  return schema || i.spec === UTILS;
}

function librariesOutsideParts(imports: Import[]) {
  return libraryImports(imports)
    .filter(i => entersAt(libraryOf(i.spec ?? ''), i.file) === false)
    .map(i => `${i.file} imports ${i.spec}`);
}

function entersAt(library: string, file: string) {
  const door = LIBRARY_DOORS.get(file);
  return door === undefined ? partFor(library, file) : door.library === library;
}

function partFor(library: string, file: string) {
  const kind = LIBRARY_PARTS.get(library);
  return kind === undefined || file.endsWith(`.${kind}.ts`);
}

function libraryExports(code: Project, root: string) {
  return code.files.flatMap(path => {
    const file = fileOf(root, path);
    const exported = exportsOf(code, path);
    const libraries = exported.flatMap(symbol => libraryOfName(code, symbol, new Set()) ?? []);
    return [...new Set(libraries)]
      .filter(library => LIBRARY_DOORS.get(file)?.library !== library)
      .map(library => `${file} exports ${library}`);
  });
}

function doorExports(code: Project, root: string) {
  return [...LIBRARY_DOORS].flatMap(([file, door]) => {
    const path = join(root, file);
    const exported = exportsOf(code, path);
    const others = exported.filter(symbol => handedOn(code, symbol, path, door) === false);
    const absent = door.names.filter(name => exported.every(symbol => symbol.name !== name));
    return [
      ...others.map(symbol => `${file} exports ${symbol.name}`),
      ...absent.map(name => `${file} exports no ${name}`),
    ];
  });
}

function handedOn(code: Project, symbol: ts.Symbol, path: string, door: Door) {
  const target = followed(code, symbol);
  const origins = originsOf(code, symbol, code.program.getSourceFile(path));
  const taken = origins.every(from => from?.spec === door.spec && from.name === symbol.name);
  const same = origins.length > 0 && taken && door.names.includes(symbol.name);
  return same && declaredOnlyIn(code, target?.declarations ?? [], door.library);
}

function declaredOnlyIn(code: Project, declarations: ts.Node[], library: string) {
  const files = declarations.map(declaration => declaration.getSourceFile().fileName);
  return files.length > 0 && files.every(file => code.libraries.get(file) === library);
}

type Origin = { spec: string; name: string } | undefined;

function originsOf(code: Project, symbol: ts.Symbol, file: ts.SourceFile | undefined): Origin[] {
  const declared = (symbol.declarations ?? []).filter(found => found.getSourceFile() === file);
  if (declared.length === 0) return starsOf(file).map(spec => ({ spec, name: symbol.name }));
  return declared.flatMap(declaration => originsAt(code, declaration));
}

function originsAt(code: Project, declaration: ts.Node): Origin[] {
  const imported = ts.isImportSpecifier(declaration);
  if (imported === false && ts.isExportSpecifier(declaration) === false) return [undefined];
  const { text } = declaration.propertyName ?? declaration.name;
  const spec = specOf(declaration);
  if (spec !== undefined) return [{ spec, name: text }];
  const checker = code.program.getTypeChecker();
  const local = imported ? undefined : checker.getExportSpecifierLocalTargetSymbol(declaration);
  return local?.declarations?.flatMap(found => originsAt(code, found)) ?? [undefined];
}

function starsOf(file: ts.SourceFile | undefined) {
  return (file?.statements ?? [])
    .filter(statement => ts.isExportDeclaration(statement) && statement.exportClause === undefined)
    .flatMap(statement => specOf(statement) ?? []);
}

function specOf(node: ts.Node) {
  const from = ts.findAncestor(
    node,
    found => ts.isImportDeclaration(found) || ts.isExportDeclaration(found),
  );
  const spec = from?.moduleSpecifier;
  return spec !== undefined && ts.isStringLiteral(spec) ? spec.text : undefined;
}

function libraryOfName(
  code: Project,
  symbol: ts.Symbol | undefined,
  seen: Set<ts.Node>,
): string | undefined {
  const target = symbol === undefined ? undefined : followed(code, symbol);
  const declarations = target?.declarations ?? [];
  const library = libraryIn(code, declarations);
  if (library !== undefined) return library;
  return declarations
    .filter(declaration => seen.has(declaration) === false)
    .map(declaration => ownLibrary(code, declaration, new Set(seen).add(declaration)))
    .find(found => found !== undefined);
}

function followed(code: Project, symbol: ts.Symbol): ts.Symbol | undefined {
  if ((symbol.flags & ts.SymbolFlags.Alias) === 0) return symbol;
  const next = code.program.getTypeChecker().getImmediateAliasedSymbol(symbol);
  return next === undefined ? undefined : followed(code, next);
}

function libraryIn(code: Project, declarations: ts.Node[]) {
  const library = declarations
    .map(declaration => code.libraries.get(declaration.getSourceFile().fileName))
    .find(found => found !== undefined);
  return library === '@types/node' ? undefined : library;
}

function ownLibrary(code: Project, declaration: ts.Node, seen: Set<ts.Node>) {
  if (platformFile(code, declaration.getSourceFile())) return undefined;
  if (ts.isTypeAliasDeclaration(declaration)) return libraryInType(code, declaration, seen);
  if (ts.isInterfaceDeclaration(declaration)) {
    return libraryExtended(code, declaration, seen) ?? libraryInType(code, declaration, seen);
  }
  return (
    libraryInValue(code, valueOf(declaration), seen) ??
    libraryQueried(code, wholeOf(declaration), seen) ??
    libraryInNamespace(code, declaration, seen)
  );
}

function libraryQueried(code: Project, node: ts.Node, seen: Set<ts.Node>) {
  const file = node.getSourceFile().fileName;
  return nodesOf(node)
    .filter(found => typeReferenceOf(found)?.type === false)
    .map(found => libraryNamed(code, found, file, seen))
    .find(library => library !== undefined);
}

function wholeOf(declaration: ts.Node): ts.Node {
  return ts.isBindingElement(declaration)
    ? ts.walkUpBindingElementsAndPatterns(declaration)
    : declaration;
}

function libraryInNamespace(code: Project, declaration: ts.Node, seen: Set<ts.Node>) {
  if (ts.isModuleDeclaration(declaration) === false) return undefined;
  const checker = code.program.getTypeChecker();
  const namespace = checker.getSymbolAtLocation(declaration.name);
  const exported = namespace === undefined ? [] : checker.getExportsOfModule(namespace);
  return exported
    .map(symbol => libraryOfName(code, symbol, seen))
    .find(library => library !== undefined);
}

function libraryInType(code: Project, node: ts.Node, seen: Set<ts.Node>) {
  const file = node.getSourceFile().fileName;
  return nodesOf(node)
    .map(found => libraryNamed(code, found, file, seen))
    .find(library => library !== undefined);
}

function libraryNamed(code: Project, node: ts.Node, file: string, seen: Set<ts.Node>) {
  const reference = typeReferenceOf(node);
  if (reference === undefined) return undefined;
  const symbol = code.program.getTypeChecker().getSymbolAtLocation(reference.name);
  const target = symbol === undefined ? undefined : followed(code, symbol);
  const library = libraryIn(code, target?.declarations ?? []);
  if (library === undefined) return libraryOfName(code, symbol, seen);
  const translated = reference.type && LIBRARY_PARTS.has(library) && partFor(library, file);
  return translated ? undefined : library;
}

function typeReferenceOf(node: ts.Node) {
  if (ts.isTypeReferenceNode(node)) return { name: lastOf(node.typeName), type: true };
  if (ts.isTypeQueryNode(node)) return { name: lastOf(node.exprName), type: false };
  if (ts.isImportTypeNode(node) === false) return undefined;
  const module = ts.isLiteralTypeNode(node.argument) ? node.argument.literal : node.argument;
  const name = node.qualifier === undefined ? module : lastOf(node.qualifier);
  return { name, type: node.isTypeOf === false };
}

function valueOf(declaration: ts.Node): ts.Node {
  if (ts.isVariableDeclaration(declaration)) return declaration.initializer ?? declaration;
  if (ts.isExportAssignment(declaration)) return declaration.expression;
  if (ts.isBindingElement(declaration)) return valueOf(declaration.parent.parent);
  return declaration;
}

function libraryInValue(code: Project, node: ts.Node, seen: Set<ts.Node>) {
  const checker = code.program.getTypeChecker();
  return nodesOf(node)
    .filter(found => ts.isIdentifier(found) && valueName(found, node))
    .filter(found => callee(found) === false && consumed(found) === false)
    .filter(
      found => extended(found) === false || baseClass(code, symbolOf(checker, found)) === false,
    )
    .map(found => ({ found, library: libraryOfName(code, valueSymbolOf(checker, found), seen) }))
    .find(({ found, library }) => library !== undefined && answeredOwn(code, found) === false)
    ?.library;
}

const symbolOf = (checker: ts.TypeChecker, node: ts.Node) => checker.getSymbolAtLocation(node);

function valueName(node: ts.Node, value: ts.Node) {
  const parent = node.parent;
  if (ts.isShorthandPropertyAssignment(parent)) return true;
  const named = 'name' in parent && parent.name === node;
  const key = ts.isBindingElement(parent) && parent.propertyName === node;
  return named === false && key === false && typed(node, value) === false;
}

function typed(node: ts.Node, value: ts.Node): boolean {
  if (node === value || classExtends(node)) return false;
  return ts.isTypeNode(node) || typed(node.parent, value);
}

function classExtends(node: ts.Node) {
  const clause = node.parent;
  if (ts.isExpressionWithTypeArguments(node) === false || ts.isHeritageClause(clause) === false) {
    return false;
  }
  return clause.token === ts.SyntaxKind.ExtendsKeyword && ts.isClassLike(clause.parent);
}

function consumed(node: ts.Node) {
  const parent = memberTop(node).parent;
  if (ts.isBinaryExpression(parent)) {
    const kind = parent.operatorToken.kind;
    return PASSING.has(kind) === false && assignment(kind) === false;
  }
  const unary = ts.isPrefixUnaryExpression(parent) || ts.isPostfixUnaryExpression(parent);
  return unary || ts.isTypeOfExpression(parent) || ts.isVoidExpression(parent);
}

function callee(node: ts.Node) {
  const top = memberTop(node);
  const parent = top.parent;
  return (ts.isCallExpression(parent) || ts.isNewExpression(parent)) && parent.expression === top;
}

function answeredOwn(code: Project, node: ts.Node) {
  const argument = memberTop(node);
  const call = argument.parent;
  if (ts.isCallExpression(call) === false && ts.isNewExpression(call) === false) return false;
  const result = code.program.getTypeChecker().getTypeAtLocation(call);
  return refersToLibrary(code, result, new Set(), 0) === false;
}

function refersToLibrary(code: Project, type: ts.Type, seen: Set<ts.Type>, depth: number): boolean {
  if (seen.has(type)) return false;
  if (depth > TYPE_DEPTH || (type.flags & UNDECIDED) !== 0) return true;
  const symbols = [type.aliasSymbol, type.getSymbol()];
  if (symbols.some(symbol => libraryIn(code, symbol?.declarations ?? []) !== undefined))
    return true;
  const next = new Set(seen).add(type);
  return partsOf(code, type).some(part => refersToLibrary(code, part, next, depth + 1));
}

function partsOf(code: Project, type: ts.Type): ts.Type[] {
  const checker = code.program.getTypeChecker();
  const references = isReference(type) ? checker.getTypeArguments(type) : [];
  const typeArguments = [...(type.aliasTypeArguments ?? []), ...references];
  if (type.isUnionOrIntersection()) return [...typeArguments, ...type.types];
  if ((type.flags & ts.TypeFlags.TypeParameter) !== 0) {
    return [checker.getBaseConstraintOfType(type) ?? checker.getUnknownType()];
  }
  const object = (type.flags & ts.TypeFlags.Object) !== 0;
  const own = object && platform(code, type.aliasSymbol ?? type.getSymbol()) === false;
  return own ? [...typeArguments, ...membersOf(code, type)] : typeArguments;
}

function isReference(type: ts.Type): type is ts.TypeReference {
  const flags = 'objectFlags' in type ? type.objectFlags : 0;
  return typeof flags === 'number' && (flags & ts.ObjectFlags.Reference) !== 0;
}

function membersOf(code: Project, type: ts.Type) {
  const checker = code.program.getTypeChecker();
  const signatures = [...type.getCallSignatures(), ...type.getConstructSignatures()];
  const parameters = signatures.flatMap(signature =>
    signature.getParameters().map(parameter => checker.getTypeOfSymbol(parameter)),
  );
  const results = signatures.map(signature => signature.getReturnType());
  const indexes = checker.getIndexInfosOfType(type).map(info => info.type);
  const bases = type.isClassOrInterface() ? checker.getBaseTypes(type) : [];
  const properties = checker.getPropertiesOfType(type).map(p => checker.getTypeOfSymbol(p));
  return [...parameters, ...results, ...indexes, ...bases, ...properties];
}

function platform(code: Project, symbol: ts.Symbol | undefined) {
  const files = (symbol?.declarations ?? []).map(declaration => declaration.getSourceFile());
  return files.length > 0 && files.every(file => platformFile(code, file));
}

const platformFile = (code: Project, file: ts.SourceFile) =>
  code.program.isSourceFileDefaultLibrary(file) ||
  code.libraries.get(file.fileName) === '@types/node';

function extended(node: ts.Node) {
  const type = node.parent;
  if (ts.isExpressionWithTypeArguments(type) === false || type.expression !== node) return false;
  const clause = type.parent;
  const extending = ts.isHeritageClause(clause) && clause.token === ts.SyntaxKind.ExtendsKeyword;
  return extending && ts.isClassDeclaration(clause.parent);
}

function baseClass(code: Project, symbol: ts.Symbol | undefined) {
  const target = symbol === undefined ? undefined : followed(code, symbol);
  if (target === undefined) return false;
  const library = libraryIn(code, target.declarations ?? []);
  return BASE_CLASSES.some(base => base.library === library && base.name === target.name);
}

function libraryExtended(code: Project, node: ts.InterfaceDeclaration, seen: Set<ts.Node>) {
  const checker = code.program.getTypeChecker();
  return (node.heritageClauses ?? [])
    .flatMap(clause => clause.types)
    .map(type => libraryOfName(code, checker.getSymbolAtLocation(lastOf(type.expression)), seen))
    .find(found => found !== undefined);
}

function lastOf(node: ts.Node): ts.Node {
  if (ts.isQualifiedName(node)) return node.right;
  if (ts.isPropertyAccessExpression(node)) return node.name;
  return node;
}

function nodesOf(node: ts.Node | undefined, found: ts.Node[] = []) {
  if (node === undefined) return found;
  found.push(node);
  ts.forEachChild(node, child => {
    nodesOf(child, found);
  });
  return found;
}

function tree(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'adx-layout-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

function jobFiles(directory: string, jobs: string) {
  return Object.fromEntries([...jobs].map(job => [`${directory}/${job}.ts`, 'export {};\n']));
}

function library(name: string, declarations: string) {
  const exports = { '.': { types: './index.d.ts' }, './*': { types: './index.d.ts' } };
  return {
    [`node_modules/${name}/package.json`]: JSON.stringify({ name, type: 'module', exports }),
    [`node_modules/${name}/index.d.ts`]: declarations,
  };
}

function config(include: string[]) {
  return {
    'package.json': JSON.stringify({ type: 'module', imports: { '#*': './*/index.ts' } }),
    'tsconfig.json': JSON.stringify({
      compilerOptions: {
        module: 'nodenext',
        noEmit: true,
        types: ['node'],
        typeRoots: [TYPE_ROOTS],
      },
      include,
    }),
  };
}

const BROKEN = {
  'package.json': JSON.stringify({
    name: '@honeyglass/adx',
    type: 'module',
    exports: { './node': { types: './dist/node/index.d.ts' } },
  }),
  'dist/node/index.d.ts': 'export {};\n',
  'tsconfig.json': JSON.stringify({
    compilerOptions: {
      module: 'nodenext',
      noEmit: true,
      lib: ['es2024'],
      types: ['node'],
      typeRoots: [TYPE_ROOTS],
    },
    include: ['index.ts', 'brand-new', 'command', 'core', 'node', 'steps', 'tool'],
  }),
  'index.ts': [
    "export * from './command/read.ts';",
    "export * from './unnamed/b.ts';",
    "import { readFileSync } from 'node:fs';",
    '',
  ].join('\n'),
  'core/answer.ts': "import { read } from '../command/read.ts';\n",
  'core/self.ts': "import '@honeyglass/adx/node';\n",
  'core/env.ts': 'export const home = process.env.HOME;\nexport const max = Math.max(1, 2);\n',
  'core/fs.ts': "export const fs = process.getBuiltinModule('node:fs');\n",
  'core/doc.ts': "/**\n * @example import { readFile } from 'node:fs';\n */\nexport {};\n",
  'core/alias.ts': [
    'const g: (id: string) => unknown = process.getBuiltinModule;',
    "process.getBuiltinModule.call(process, 'node:os');",
    "Reflect.apply(process.getBuiltinModule, process, ['node:path']);",
    '',
  ].join('\n'),
  'core/load.ts': [
    "const os = globalThis.process['getBuiltinModule']('node:os');",
    'const { getBuiltinModule } = process;',
    '',
  ].join('\n'),
  'core/hidden.ts': "const p = globalThis['process'];\np['getBuiltinModule']('node:fs');\n",
  'core/taken.ts': 'const { process } = globalThis;\n',
  'core/web.ts': [
    "const path = new URL('x').pathname;",
    'const signal: AbortSignal = AbortSignal.timeout(1);',
    "signal.addEventListener('abort', () => {});",
    "const digest = crypto.subtle.digest('SHA-256', new Uint8Array());",
    'console.log(signal.aborted, navigator.userAgent, navigator.platform, globalThis.URL);',
    'const timer = setTimeout(() => {}, 1).unref();',
    'timer.close();',
    'const bytes = Buffer.from(path);',
    'const here = [__dirname, import.meta.dirname, import.meta.filename, import.meta.main];',
    "const near = [new URL('x', import.meta.url), import.meta.resolve('./x.ts')];",
    "new URLPattern({ pathname: '/x' }).test('x');",
    'const timing = [performance.now(), performance.nodeTiming, performance.eventLoopUtilization()];',
    'const logger = console.Console;',
    "new MessageChannel().port1.on('message', () => {});",
    'const later = setTimeout.__promisify__;',
    '',
  ].join('\n'),
  'core/typed.ts':
    'export type Bytes = Buffer;\nexport type Wait = NodeJS.Timeout;\nexport type Meta = ImportMeta;\n',
  'command/read.ts': "import { Step } from '../steps/step.ts';\nimport '../core/answer.ts';\n",
  'command/list.mts': "import { Step } from '../steps/step.ts';\n",
  'command/notes.js': "import '../steps/step.ts';\n",
  'brand-new/a.ts': [
    "import { readFile } from 'node:fs/promises';",
    "import 'path';",
    "const os = await import('node:os');",
    '',
  ].join('\n'),
  'node/fs.ts': "import { readFile } from 'node:fs/promises';\nexport const cwd = process.cwd();\n",
  'node/load.ts': [
    "import { createRequire } from 'node:module';",
    "createRequire(import.meta.url)('../tool/tool.ts');",
    "require('../steps/step.ts');",
    "module.require('../command/read.ts');",
    'const load = createRequire(import.meta.url);',
    'load(name);',
    '',
  ].join('\n'),
  'tool/tool.ts': "import { read } from '../command/read.ts';\nimport '../node/fs.ts';\n",
  'steps/step.ts': "type T = import('../values/source.ts').T;\nawait import(name);\n",
  'unnamed/b.ts': "import '../steps/step.ts';\nexport const argv = process.argv;\n",
};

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
  'core/index.ts':
    "/**\n * @example import { answer } from '#core';\n */\nexport * from './answer.ts';\n",
  'core/answer.ts': "import '#core';\nexport const answer = 1;\n",
  'list/index.ts': "export * from './paged.ts';\n",
  'list/linked.ts': "import './link/answer.ts';\n",
  'list/paged.ts': [
    "import '../core/answer.ts';",
    "import '#core/answer';",
    "import 'path';",
    "import './missing.ts';",
    "import '../index.ts';",
    'export const paged = 1;',
    '',
  ].join('\n'),
  'list/typed.ts': "import type { answer } from '../core/answer.ts';\n",
  'list/exported.ts': "export { answer } from '../core/answer.ts';\n",
  'list/lazy.ts': "const answer = await import('../core/answer.ts');\n",
  'node/index.ts': "export * from './write.ts';\n",
  'node/write.ts': "import '@honeyglass/adx/node';\n",
  'steps/step.ts':
    "import '#core';\nimport '#list';\nimport '#nope';\nimport 'nope';\nimport 'linked';\n",
  'node_modules/linked/package.json': JSON.stringify({ name: 'linked', types: 'index.d.ts' }),
};

const BROKEN_BIN = {
  'package.json': JSON.stringify({
    name: 'broken',
    type: 'module',
    imports: { '#*': './*/index.ts' },
  }),
  'tsconfig.json': JSON.stringify({
    compilerOptions: { module: 'nodenext', noEmit: true, types: [] },
    include: ['bin', 'cli', 'kit', 'node', 'tool'],
  }),
  'bin/tool.ts': [
    "import { main } from '#cli';",
    "import '#node';",
    "import '#tool';",
    "import '#kit';",
    'if (ready) await main();',
    'ready && main();',
    'await main(ready ?? other);',
    'main().then(main);',
    'main().catch(handler);',
    'await main(`${ready}`);',
    'void main();',
    "await main('x', 1, true, `plain`, config.home);",
    'await main();',
    '',
  ].join('\n'),
  'cli/index.ts': 'export const main = async () => {};\n',
  'kit/index.ts': "export * from './run.ts';\n",
  'kit/run.ts': "import '#cli';\nexport const run = 1;\n",
  'node/index.ts': 'export {};\n',
  'tool/index.ts': "export * from './call.ts';\n",
  'tool/call.ts': "import '#cli';\nexport const call = 1;\n",
};

const ZOD = {
  ...library(
    'zod',
    "import * as z from './external.js';\nexport * from './external.js';\nexport { z, z as default };\n",
  ),
  'node_modules/zod/package.json': JSON.stringify({
    name: 'zod',
    type: 'module',
    exports: { '.': { types: './index.d.ts' }, './mini': { types: './mini/index.d.ts' } },
  }),
  'node_modules/zod/external.d.ts':
    'export declare function string(): unknown;\nexport type output<AnySchema> = AnySchema;\nexport interface ZodType {}\nexport interface ZodObject {}\n',
  'node_modules/zod/mini/index.d.ts':
    "import * as z from './external.js';\nexport * from './external.js';\nexport { z };\n",
  'node_modules/zod/mini/external.d.ts': 'export declare function string(): unknown;\n',
};

const BROKEN_TESTS = {
  'package.json': JSON.stringify({
    name: '@honeyglass/adx',
    type: 'module',
    imports: { '#list': './list/paged.ts', '#*': './*/index.ts' },
    exports: { '.': { types: './dist/index.d.ts' } },
  }),
  'tsconfig.json': JSON.stringify({
    compilerOptions: { module: 'nodenext', rootDir: '.', outDir: 'dist', types: [] },
    include: ['index.ts', 'core', 'list'],
  }),
  'tests/tsconfig.json': JSON.stringify({
    compilerOptions: { module: 'nodenext', types: ['node'], typeRoots: [TYPE_ROOTS] },
  }),
  'tests/api/load.api.spec.ts': [
    "import { createRequire } from 'node:module';",
    'const require = createRequire(import.meta.url);',
    "require('../../core/answer.ts');",
    "require('../utils/x.ts');",
    '',
  ].join('\n'),
  ...ZOD,
  'dist/index.d.ts': 'export {};\n',
  'dist/core/answer.d.ts': 'export {};\n',
  'index.ts': "export * from '#core';\n",
  'core/index.ts': "export * from './answer.ts';\n",
  'core/answer.ts': 'export const answer = 1;\n',
  'list/index.ts': "export * from './paged.ts';\n",
  'list/paged.ts': 'export const paged = 1;\n',
  'proto/x.ts': 'export {};\n',
  'tests/api/list.api.spec.ts': [
    "import { test } from 'node:test';",
    "import { z } from 'zod';",
    "import '@honeyglass/adx';",
    "import { answer } from '#core';",
    "import '../../dist/core/answer.js';",
    "import '../utils/x.ts';",
    "import '../../mocks/server.mock.ts';",
    "import 'fs';",
    "import 'nope';",
    "import '#core/answer';",
    "import '#list';",
    "import '../../core/answer.ts';",
    "import '../../index.ts';",
    "import '../../proto/x.ts';",
    "import '../utils/link/answer.ts';",
    "import 'linked';",
    '',
  ].join('\n'),
  'node_modules/linked/package.json': JSON.stringify({ name: 'linked', types: 'index.d.ts' }),
  'tests/e2e/list.e2e.spec.ts': "import type { paged } from '../../list/paged.ts';\n",
  'tests/internals/paged.internals.spec.ts': [
    "import '../../list/paged.ts';",
    "import '../../core/answer.ts';",
    "import '../../index.ts';",
    "import '../../proto/x.ts';",
    "const lazy = await import('../../list/index.ts');",
    'const named = await import(lazy.name);',
    '',
  ].join('\n'),
  'tests/utils/x.ts': "export * from '../../core/answer.ts';\n",
  'mocks/server.mock.ts': [
    "import 'node:http';",
    "import './other.mock.ts';",
    "import '../tests/utils/x.ts';",
    "import '../core/answer.ts';",
    '',
  ].join('\n'),
  'mocks/other.mock.ts': 'export {};\n',
};

const BROKEN_PACKAGES = {
  ...config(['core']),
  'package.json': JSON.stringify({
    name: '@honeyglass/adx',
    type: 'module',
    imports: { '#*': './*/index.ts' },
    exports: {
      '.': { types: './dist/index.d.ts' },
      './utils': { types: './dist/utils/index.d.ts' },
    },
    dependencies: { zod: '4.6.7', uninstalled: '1.0.0' },
    peerDependencies: { '@honeyglass/utils': '1.0.0' },
    devDependencies: { 'zod-test-only': 'npm:zod@4.6.5', '@types/node': '24.0.0' },
  }),
  'proto/tsconfig.json': JSON.stringify({
    compilerOptions: { module: 'nodenext', types: ['node'], typeRoots: [TYPE_ROOTS] },
  }),
  'dist/index.d.ts': 'export {};\n',
  'dist/utils/index.d.ts': 'export {};\n',
  // No exports, so the compiler follows a path that leaves the package by `..`.
  'node_modules/zod/package.json': JSON.stringify({ name: 'zod', types: 'index.d.ts' }),
  'node_modules/zod/index.d.ts': 'export declare function string(): unknown;\n',
  'node_modules/zod/v4/core.d.ts': 'export declare function string(): unknown;\n',
  ...library('zod-test-only', 'export declare function string(): unknown;\n'),
  ...library('nowhere', 'export {};\n'),
  ...library('@honeyglass/utils', 'export {};\n'),
  ...library('@honeyglass/other', 'export {};\n'),
  ...library('@types/node', 'export {};\n'),
  'core/index.ts': [
    "import 'node:fs';",
    "import 'zod';",
    "import type { string } from 'zod/v4/core.js';",
    "import '@honeyglass/utils/ts';",
    "import './answer.ts';",
    "import '#core';",
    '',
  ].join('\n'),
  'core/answer.ts': [
    "import type { string } from 'zod-test-only';",
    "export { string as text } from 'zod-test-only/v4/core';",
    "import '@types/node/fs';",
    "import 'nowhere';",
    "import 'missing';",
    "import '@honeyglass/adx';",
    "import type { string as other } from 'zod/../zod-test-only/index.js';",
    "import 'zod/../zod-test-only/index.js';",
    "import '@honeyglass/adx/../../zod-test-only/index.js';",
    "import 'uninstalled';",
    '',
  ].join('\n'),
  'proto/hello.ts': [
    "import 'node:fs';",
    "import '@honeyglass/adx';",
    "import '@honeyglass/adx/utils';",
    "import 'zod';",
    "import '@honeyglass/utils/ts';",
    "import './friends.ts';",
    "import '../proto/friends.ts';",
    '',
  ].join('\n'),
  'tests/x.ts': 'export {};\n',
  'proto/friends.ts': [
    "import type { string } from 'zod-test-only';",
    "import '@types/node/fs';",
    "import '@honeyglass/other';",
    "import 'nowhere';",
    "import 'missing';",
    "await import('zod-test-only');",
    "import '../node_modules/zod-test-only/index.js';",
    "import '../core/index.ts';",
    "import '../tests/x.ts';",
    "import './linked.ts';",
    "import './absent.ts';",
    "import '#core';",
    "import type { string as other } from '@honeyglass/adx/../../zod-test-only/index.js';",
    "import '@honeyglass/adx/../../zod-test-only/index.js';",
    "import '@honeyglass/adx/../../../core/index.ts';",
    "import 'zod/../zod-test-only/index.js';",
    "import 'uninstalled';",
    "import 'uninstalled/../zod-test-only/index.js';",
    'const name: string = process.title;',
    'await import(name);',
    '',
  ].join('\n'),
};

const BROKEN_MODULES = {
  'bin/tool.js': 'await main();\n',
  'c.mts': 'export {};\n',
  'kit/run.mjs': 'export {};\n',
  'kit/run.ts': 'export {};\n',
  'tests/a.cjs': 'module.exports = {};\n',
  'tool/d.cts': 'export {};\n',
  'dist/bin/tool.js': 'export {};\n',
  'node_modules/x/index.js': 'export {};\n',
  'proto/node_modules/y/index.mjs': 'export {};\n',
};

const BROKEN_JOBS = {
  ...config(['bin', 'full', 'over']),
  ...jobFiles('full', 'abcdefghijklm'),
  'full/a.schema.ts': 'export {};\n',
  'full/with.x.ts': 'export {};\n',
  'full/with.y.ts': 'export {};\n',
  'full/data.json': '{}\n',
  'full/index.ts': 'export {};\n',
  'full/issues.ts': 'export {};\n',
  'full/limits.ts': 'export {};\n',
  'full/README.md': '# full\n',
  'full/.DS_Store': '',
  ...jobFiles('over', 'abcdefghijklmno'),
  'over/data.json': '{}\n',
  ...jobFiles('bin', 'abcdefghijklmnop'),
};

const BROKEN_PARTS = {
  ...config(['read', 'tool']),
  'tool/tool.ts': "import { read } from '#read';\nimport { outside } from '../read/outside.ts';\n",
  'read/outside.ts': 'export const outside = 1;\n',
  'read/index.ts': "export { read } from './documents.ts';\nexport { web } from './web.ts';\n",
  'read/documents.ts': [
    "import { clean } from './clean.ts';",
    "import type { Kind } from './text.ts';",
    "import { Document } from './documents.schema.ts';",
    "import * as issue from './issues.ts';",
    "import { web } from './web.ts';",
    'export const read = 1;',
    '',
  ].join('\n'),
  'read/clean.ts': 'export const clean = (text: string) => text;\n',
  'read/text.ts': 'export type Kind = string;\n',
  'read/sources.ts': "import type { Kind } from './text.ts';\n",
  'read/documents.schema.ts': 'export const Document = 1;\n',
  'read/issues.ts': 'export {};\n',
  'read/web.ts': 'export const web = 1;\n',
};

const BROKEN_CONSTANTS = {
  ...config(['bin', 'core', 'list']),
  'core/index.ts': "export { WIDTH } from './limits.ts';\nexport * from './load.ts';\n",
  'core/limits.ts': 'export const WIDTH = 10;\n',
  'core/issues.ts': "export const CODE = 'X';\n",
  'core/load.ts': "export const load = () => ['a'];\n",
  'list/paged.ts': [
    "import * as core from '#core';",
    "import { WIDTH, load } from '#core';",
    "import * as other from './other.ts';",
    "import { TOLD } from './other.ts';",
    'const NAME = `cv-${WIDTH}`;',
    'export const GAP = -WIDTH / 2;',
    "const KINDS = new Set(['a', 'b']);",
    "const EPOCH = new Date('2000-01-01T00:00:00Z');",
    'const SIZES = { [NAME]: 1, ...{ big: WIDTH }, GAP } as const;',
    "const ROLE = WIDTH > 1 ? 'wide' : 'narrow';",
    'const HALF = core.WIDTH / 2;',
    'const LETTERS = NAME.length;',
    'export var VAR = 10;',
    'export let LET = <number>20;',
    'const KIND = typeof VAR;',
    'let COUNTER = 0;',
    'var TOTAL = 0;',
    'export const TOP = Math.max(10, WIDTH);',
    'const FROZEN = Object.freeze({ a: 1 });',
    'const DAY = new Date(Date.UTC(2020, 0, 1));',
    'const CIRCLE = Math.PI * 2;',
    'const NOTHING = undefined;',
    'const WRITES = [undefined, false];',
    'const ENDLESS = -Infinity;',
    'const UNSET = NaN;',
    "const TABLE = new Map([['a', 1]]);",
    'const PATTERN = String.raw`cv-${NAME}`;',
    'const NONE = void 0;',
    'const BIGGEST = Number.MAX_SAFE_INTEGER;',
    'const ABSENT = globalThis.undefined;',
    'enum Mode { Fast, Slow }',
    'enum Size { S = 1, M = S * 2, L = Size.M * 2 }',
    'const LARGE = Size.L;',
    'const NOW = Date.now();',
    'const TODAY = new Date();',
    'const EMPTY = new Set();',
    'const CALLED = void load();',
    'enum Moment { Now = Date.now() }',
    'const RANDOM = Math.random();',
    'const PICK = Math.random;',
    'const ID = crypto.randomUUID();',
    'const COUNT = load().length;',
    'const ARGS = process.argv.length;',
    'const BYTES = Buffer.from(NAME).byteLength;',
    'const pt = (n: number) => n * 20;',
    'const WIDE = pt(3);',
    'export var V = { n: 1 };',
    "const FILLED = new Set(['a']);",
    'const GONE = { n: 1 };',
    'const SUM = { n: 1 };',
    'const STEPS = { n: 1 };',
    "const KEPT = ['a', 'b'];",
    'export function count() {',
    '  const inner = 1;',
    '  COUNTER += inner;',
    '  TOTAL++;',
    '  V.n = 2;',
    "  FILLED.add('b');",
    '  delete GONE.n;',
    '  SUM.n += 1;',
    "  STEPS['n']++;",
    "  other.SHARED.push('b');",
    '  TOLD.reverse();',
    "  return KEPT.join(',');",
    '}',
    'export default { WIDE: VAR };',
    '',
  ].join('\n'),
  'list/limits.ts': 'export const LIMIT = 1;\n',
  'list/late.ts': "import { Infinity } from './other.ts';\nconst SOON = Infinity;\n",
  'list/other.ts': [
    "export const SHARED = ['a'];",
    "export const TOLD = ['b'];",
    'const Infinity = Date.now();',
    'export { Infinity };',
    '',
  ].join('\n'),
  'bin/tool.ts': 'const ROLE = 1;\n',
};

const BROKEN_CODES = {
  ...config(['bin', 'core', 'list', 'issues.ts']),
  'core/code.ts': 'export function code(name: string) {\n  return name;\n}\n',
  'core/index.ts': "export { code } from './code.ts';\n",
  'core/issues.ts': "import { code } from './code.ts';\nexport const BUSY = code('BUSY');\n",
  'list/issues.ts': [
    "import * as core from '#core';",
    "import { code } from '#core';",
    "export const GONE = code('GONE');",
    "export const HELD = core.code('HELD');",
    'export const make = code;',
    'export const wrap = (label: string) => code(label);',
    'export function raised(name: string) {',
    '  return code(name);',
    '}',
    'export class Made {',
    "  kind = code('MADE_TOO');",
    '}',
    '',
  ].join('\n'),
  'list/taken.ts':
    "import * as core from '#core';\nconst { code } = core;\nexport const A = code('A');\n",
  'list/awaited.ts': "const { code } = await import('#core');\nexport const B = code('B');\n",
  'list/param.ts': [
    "import type * as core from '#core';",
    'export function make({ code }: typeof core) {',
    "  return code('D');",
    '}',
    '',
  ].join('\n'),
  'list/short.ts': "import { code } from '#core';\nexport const all = { code };\n",
  'list/paged.ts': "import { code } from '#core';\nexport const LATE = code('LATE');\n",
  'list/renamed.ts':
    "import { code as raise } from '#core';\nexport const OTHER = raise('OTHER');\n",
  'list/space.ts': "import * as core from '#core';\nexport const SPACE = core['code']('SPACE');\n",
  'list/held.ts':
    "import { code } from '#core';\nconst make = code;\nexport const MADE = make('MADE');\n",
  'list/passed.ts': "export { code as raise } from '#core';\n",
  'list/called.ts': "import { raise } from './passed.ts';\nexport const VIA = raise('VIA');\n",
  'list/own.ts':
    "function code(name: string) {\n  return name;\n}\nexport const MINE = code('MINE');\n",
  'list/typed.ts': "import type { code } from '#core';\nexport type Make = typeof code;\n",
  'list/deep/issues.ts': "import { code } from '#core';\nexport const DEEP = code('DEEP');\n",
  'bin/tool.ts': "import { code } from '#core';\ncode('BIN');\n",
  'bin/issues.ts': "import { code } from '#core';\nexport const BIN_TOO = code('BIN_TOO');\n",
  'issues.ts': "import { code } from '#core';\nexport const ROOT = code('ROOT');\n",
};

const LIBRARIES = {
  ...ZOD,
  ...library(
    'rxjs',
    'export declare class Observable<Value> { value: Value }\nexport declare class Subject {}\nexport declare function of(value: unknown): unknown;\n',
  ),
  ...library(
    'unbash',
    'export declare class Script {}\nexport interface Options {}\nexport declare class RefusalError {}\n',
  ),
  ...library(
    '@honeyglass/utils',
    'export declare function $try(f?: () => unknown): void;\nexport declare class RefusalError extends Error {}\nexport declare class Other {}\nexport declare const UNSAFE_RUN: RegExp;\n',
  ),
  ...library(
    'other',
    "export { string as z } from 'zod';\nexport { Other as RefusalError } from '@honeyglass/utils/ts';\n",
  ),
};

const BROKEN_LIBRARIES = {
  ...config(['core', 'list', 'node', 'utils', 'zod']),
  ...LIBRARIES,
  'core/remote.rxjs.ts': "import * as rxjs from 'rxjs';\n",
  'core/remote.ts': "import type { Observable } from 'rxjs';\n",
  'list/paged.ts':
    "import { Script } from 'unbash';\nimport { $try } from '@honeyglass/utils/ts';\n",
  'list/steps.ts':
    "import { Script } from 'unbash';\nimport { $try } from '@honeyglass/utils/ts';\n",
  'list/page.ts': "import { z } from 'zod';\n",
  'list/page.schema.ts': "import { z } from 'zod';\n",
  'list/size.schema.ts': "import { z } from 'zod';\n",
  'list/zod.rxjs.ts': "import { z } from 'zod';\n",
  'node/network.rxjs.ts': "import { of } from 'rxjs';\n",
  'utils/index.ts': [
    "export { RefusalError } from '@honeyglass/utils/ts';",
    "export { Script } from 'unbash';",
    "export { z } from 'zod';",
    '',
  ].join('\n'),
  'zod/index.ts': "export { z } from 'zod';\nexport { Script } from 'unbash';\n",
};

const BROKEN_EXPORTS = {
  ...config(['core', 'list', 'utils', 'zod']),
  ...LIBRARIES,
  'core/command.schema.ts':
    "import type { z } from 'zod';\nexport type Schema = z.ZodType;\nexport type Obj = z.ZodObject;\n",
  'core/remote.rxjs.ts':
    "import type * as rxjs from 'rxjs';\nexport type Observable<Value> = rxjs.Observable<Value>;\nexport type Subject = rxjs.Subject;\n",
  'core/index.ts':
    "export type { Schema } from './command.schema.ts';\nexport type { Subject } from './remote.rxjs.ts';\n",
  'core/input.ts':
    "import type { Schema } from './command.schema.ts';\nexport type Input = Schema;\n",
  'core/schema.ts': "import type { z } from 'zod';\nexport type Schema = z.ZodType;\n",
  'core/wrong.rxjs.ts': "import type { z } from 'zod';\nexport type Schema = z.ZodType;\n",
  'core/typed.schema.ts': "export type { ZodType } from 'zod';\n",
  'core/zod.schema.ts': "import type { z } from 'zod';\nexport type Zod = typeof z;\n",
  'core/of.rxjs.ts':
    "import type * as rxjs from 'rxjs';\ntype Of = typeof rxjs.of;\nexport type Once = Of;\n",
  'core/shape.schema.ts':
    "import type { z } from 'zod';\nexport interface Shape extends z.ZodType {}\n",
  'core/values.rxjs.ts': "import { of } from 'rxjs';\nexport const once = of;\n",
  'core/refused.ts':
    "import { RefusalError } from '@honeyglass/utils/ts';\nexport class Refused extends RefusalError {}\n",
  'core/other.ts':
    "import { Other } from '@honeyglass/utils/ts';\nexport class Mine extends Other {}\n",
  'core/passed.ts': "export { RefusalError } from '@honeyglass/utils/ts';\n",
  'core/held.ts':
    "import { RefusalError } from '@honeyglass/utils/ts';\nexport const Held = class extends RefusalError {};\n",
  'core/refusal.ts':
    "import type { RefusalError } from '@honeyglass/utils/ts';\nexport interface Refusal extends RefusalError {}\n",
  'core/lookalike.ts':
    "import { RefusalError } from 'unbash';\nexport class Lookalike extends RefusalError {}\n",
  'list/images.ts': "export { $try } from '@honeyglass/utils/ts';\n",
  'list/sent.ts': [
    "import { UNSAFE_RUN } from '@honeyglass/utils/ts';",
    "import { z } from 'zod';",
    'export class Line {',
    '  sending(label: string) {',
    "    return { label: label.replace(UNSAFE_RUN, ' '), size: Object.keys(z).length, name: String(z) };",
    '  }',
    '}',
    '',
  ].join('\n'),
  'list/grown.ts': [
    "import { z } from 'zod';",
    'type Tree = { children: Tree[] };',
    'declare function grow(x: unknown): Tree;',
    'export const tree = grow(z);',
    '',
  ].join('\n'),
  'list/boxed.ts': [
    "import { z } from 'zod';",
    'declare function box(x: unknown): { open<Value>(): Value };',
    'export const boxed = box(z);',
    '',
  ].join('\n'),
  'list/frozen.ts': "import { z } from 'zod';\nexport const frozen = Object.freeze(z);\n",
  'list/promised.ts': "import { z } from 'zod';\nexport const later = Promise.resolve(z);\n",
  'list/same.ts': [
    "import { z } from 'zod';",
    'function id<Value>(x: Value) {',
    '  return x;',
    '}',
    'export const same = id(z);',
    '',
  ].join('\n'),
  'list/loose.ts': [
    "import { z } from 'zod';",
    'declare function loose(x: unknown): any;',
    'export const kept = loose(z);',
    '',
  ].join('\n'),
  'list/wrap.ts': [
    "import { Script } from 'unbash';",
    'declare function wrap(x: unknown): Script;',
    'export const wrapped = wrap(Script);',
    '',
  ].join('\n'),
  'list/shapes.d.ts':
    "import { Script } from 'unbash';\nexport declare class Shape extends Script {}\n",
  'list/shaped.ts': "import { Shape } from './shapes.js';\nexport const shape = Shape;\n",
  'list/both.schema.ts':
    "import { z } from 'zod';\nexport const Size = z;\nexport type Size = z.ZodType;\n",
  'list/expression.ts':
    "import { Script } from 'unbash';\nexport const Page = class extends Script {};\n",
  'list/wrapped.ts': "import { Script } from 'unbash';\nexport class Page extends (Script) {}\n",
  'list/called.ts': [
    "import { Script } from 'unbash';",
    'const id = <Value>(t: Value) => t;',
    'export class Page extends id(Script) {}',
    '',
  ].join('\n'),
  'list/returned.ts': "import { z } from 'zod';\nexport function lazy() {\n  return z;\n}\n",
  'list/static.ts': "import { z } from 'zod';\nexport class Box {\n  static z = z;\n}\n",
  'list/space.ts':
    "import { Script } from 'unbash';\nexport namespace N {\n  export const S = Script;\n}\n",
  'list/form.ts': [
    "import { z } from 'zod';",
    'export class Form {',
    '  parse(schema = z) {',
    '    return schema;',
    '  }',
    '}',
    '',
  ].join('\n'),
  'list/checked.ts': [
    "import { z } from 'zod';",
    'export function isSchema(value: unknown, as: z.ZodType) {',
    '  return value instanceof z.ZodType && typeof z.string === "function";',
    '}',
    'export function parsed(text: string) {',
    '  return z.string().parse(text);',
    '}',
    '',
  ].join('\n'),
  'list/missing.ts': 'export class Missing extends Error {}\n',
  'list/wrapped.schema.ts': "import { z } from 'zod';\nexport const wrapped = { z };\n",
  'list/listed.schema.ts': "import { z } from 'zod';\nexport const listed = [z];\n",
  'list/either.schema.ts': "import { z } from 'zod';\nexport const either = true ? z : z;\n",
  'list/lazy.schema.ts': "import { z } from 'zod';\nexport const lazy = () => z;\n",
  'list/sure.schema.ts': "import { z } from 'zod';\nexport const sure = z!;\n",
  'list/options.ts':
    "import type * as unbash from 'unbash';\nexport type Options = unbash.Options;\n",
  'list/base.ts':
    "import type { Options } from 'unbash';\ntype Base = Options;\nexport type Own = Base;\n",
  'list/kind.ts': "import * as unbash from 'unbash';\nexport type Kind = typeof unbash.Script;\n",
  'list/run.ts':
    "import type { Options } from 'unbash';\nexport interface Run extends Options {}\n",
  'list/script.ts': "import { Script } from 'unbash';\nexport class Page extends Script {}\n",
  'list/derived.schema.ts': [
    "import { z } from 'zod';",
    'export const Size = z.string();',
    'export type Size = z.output<typeof Size>;',
    '',
  ].join('\n'),
  'list/name.schema.ts': "import { z } from 'zod';\nexport const y = z;\n",
  'list/member.schema.ts': "import { z } from 'zod';\nexport const text = (z.string);\n",
  'list/namespace.ts':
    "import * as unbash from 'unbash';\nexport const kind = unbash.Script as unknown;\n",
  'list/copy.schema.ts':
    "import { z } from 'zod';\nconst same = z;\nexport const again = same satisfies unknown;\n",
  'list/destructured.schema.ts': "import { z } from 'zod';\nexport const { string } = z;\n",
  'list/made.ts': [
    "import * as unbash from 'unbash';",
    "import { z } from 'zod';",
    'export const schema = z.string();',
    'export const script = new unbash.Script();',
    'export const shape = schema;',
    'export default z.string();',
    '',
  ].join('\n'),
  'list/photo.schema.ts': "export { z } from 'zod';\n",
  'list/words.ts': "export * from 'unbash';\n",
  'list/render.ts': [
    "import { $try } from '@honeyglass/utils/ts';",
    "import { Script } from './words.ts';",
    'export const render = () => $try(() => new Script());',
    '',
  ].join('\n'),
  'list/render.types.ts': "export type { Options } from 'unbash';\n",
  'list/size.schema.ts': [
    "import { z } from 'zod';",
    'export { z };',
    'export const Size = z.string();',
    '',
  ].join('\n'),
  'list/many.schema.ts': "import type { z } from 'zod';\nexport type Many = Array<typeof z>;\n",
  'list/many.ts': "import type { z } from 'zod';\nexport type Many = Array<typeof z>;\n",
  'list/out.schema.ts': "import type { z } from 'zod';\nexport type Out = z.output<typeof z>;\n",
  'list/out.ts': "import type { z } from 'zod';\nexport type Out = z.output<typeof z>;\n",
  'list/held.schema.ts':
    "import type * as unbash from 'unbash';\nexport type Held = { s: typeof unbash.Script };\n",
  'list/held.ts':
    "import type * as unbash from 'unbash';\nexport type Held = { s: typeof unbash.Script };\n",
  'list/field.ts': "import type { z } from 'zod';\nexport interface Field {\n  s: typeof z;\n}\n",
  'list/imported.ts': "export type Kept = import('unbash').Options;\n",
  'list/module.schema.ts': "export type Whole = typeof import('zod');\n",
  'list/space.schema.ts':
    "import type { z } from 'zod';\nexport namespace Inner {\n  export type X = typeof z;\n}\n",
  'list/inner.ts':
    "import type * as unbash from 'unbash';\nexport namespace Inner {\n  export type O = unbash.Options;\n}\n",
  'list/value.schema.ts':
    "import type { z } from 'zod';\nexport const value: typeof z | undefined = undefined;\n",
  'list/value.ts':
    "import type * as unbash from 'unbash';\nexport const value: typeof unbash.Script | undefined = undefined;\n",
  'list/signed.schema.ts': [
    "import type { z } from 'zod';",
    'export function lib(): typeof z | undefined {',
    '  return undefined;',
    '}',
    '',
  ].join('\n'),
  'list/kept.schema.ts':
    "import type { z } from 'zod';\nexport class Kept {\n  s: typeof z | undefined;\n}\n",
  'list/taken.schema.ts': [
    "import type { z } from 'zod';",
    'export const { a }: { a: typeof z | undefined } = { a: undefined };',
    '',
  ].join('\n'),
  'list/table.schema.ts': [
    "import type { z } from 'zod';",
    'export type Table = { [name: string]: z.ZodType };',
    'export interface Field {',
    '  schema: z.ZodType;',
    '}',
    '',
  ].join('\n'),
  'utils/index.ts':
    "export { RefusalError } from '@honeyglass/utils/ts';\nexport { Script } from 'unbash';\n",
  'utils/passed.ts': "export { RefusalError } from '@honeyglass/utils/ts';\n",
  'zod/index.ts': "export { z } from 'zod';\nexport { Script } from 'unbash';\n",
  'zod/passed.ts': "export { z } from 'zod';\n",
};

const HANDED = {
  'utils/index.ts': "export { RefusalError } from '@honeyglass/utils/ts';\n",
  'zod/index.ts': "export { z } from 'zod';\n",
};

const DOORS: { file: string; text: string; beside?: Record<string, string>; found: string[] }[] = [
  {
    file: 'utils/index.ts',
    text: "export { RefusalError } from '@honeyglass/utils/ts';\n",
    found: [],
  },
  {
    file: 'utils/index.ts',
    text: "export { $try, RefusalError } from '@honeyglass/utils/ts';\n",
    found: ['utils/index.ts exports $try'],
  },
  {
    file: 'utils/index.ts',
    text: "export * from '@honeyglass/utils/ts';\n",
    found: [
      'utils/index.ts exports $try',
      'utils/index.ts exports Other',
      'utils/index.ts exports UNSAFE_RUN',
    ],
  },
  {
    file: 'utils/index.ts',
    text: "export { Other as RefusalError } from '@honeyglass/utils/ts';\n",
    found: ['utils/index.ts exports RefusalError'],
  },
  {
    file: 'utils/index.ts',
    text: "export { RefusalError } from 'unbash';\n",
    found: ['utils/index.ts exports RefusalError'],
  },
  {
    file: 'utils/index.ts',
    text: 'export class RefusalError extends Error {}\n',
    found: ['utils/index.ts exports RefusalError'],
  },
  {
    file: 'utils/index.ts',
    text: 'export {};\n',
    found: ['utils/index.ts exports no RefusalError'],
  },
  {
    file: 'utils/index.ts',
    text: "export { RefusalError } from 'other';\n",
    found: ['utils/index.ts exports RefusalError'],
  },
  {
    file: 'utils/index.ts',
    text: "export { RefusalError } from '@honeyglass/utils';\n",
    found: ['utils/index.ts exports RefusalError'],
  },
  {
    file: 'utils/index.ts',
    text: "export { RefusalError } from '@honeyglass/utils/ts';\nexport namespace RefusalError {\n  export type Kind = string;\n}\n",
    found: ['utils/index.ts exports RefusalError'],
  },
  {
    file: 'utils/index.ts',
    text: "export namespace RefusalError {\n  export type Kind = string;\n}\nexport { RefusalError } from '@honeyglass/utils/ts';\n",
    found: ['utils/index.ts exports RefusalError'],
  },
  {
    file: 'utils/index.ts',
    text: "export { RefusalError } from '@honeyglass/utils/ts';\ndeclare module '@honeyglass/utils/ts' {\n  export namespace RefusalError {\n    export type Kind = string;\n  }\n}\n",
    found: ['utils/index.ts exports RefusalError'],
  },
  {
    file: 'utils/index.ts',
    text: "export { RefusalError } from '@honeyglass/utils/ts';\n",
    beside: {
      'utils/more.ts':
        "export {};\ndeclare module '@honeyglass/utils/ts' {\n  export namespace RefusalError {\n    export type Kind = string;\n  }\n}\n",
    },
    found: ['utils/index.ts exports RefusalError'],
  },
  { file: 'zod/index.ts', text: "export { z } from 'zod';\n", found: [] },
  {
    file: 'zod/index.ts',
    text: "export { z, ZodType } from 'zod';\n",
    found: ['zod/index.ts exports ZodType'],
  },
  {
    file: 'zod/index.ts',
    text: "export * from 'zod';\n",
    found: [
      'zod/index.ts exports string',
      'zod/index.ts exports output',
      'zod/index.ts exports ZodType',
      'zod/index.ts exports ZodObject',
    ],
  },
  {
    file: 'zod/index.ts',
    text: "export { string as z } from 'zod';\n",
    found: ['zod/index.ts exports z'],
  },
  {
    file: 'zod/index.ts',
    text: "export { default as z } from 'zod';\n",
    found: ['zod/index.ts exports z'],
  },
  {
    file: 'zod/index.ts',
    text: "export * as z from 'zod';\n",
    found: ['zod/index.ts exports z'],
  },
  {
    file: 'zod/index.ts',
    text: 'export const z = 1;\n',
    found: ['zod/index.ts exports z'],
  },
  {
    file: 'zod/index.ts',
    text: "export { z } from 'other';\n",
    found: ['zod/index.ts exports z'],
  },
  {
    file: 'zod/index.ts',
    text: "export { z } from 'zod/mini';\n",
    found: ['zod/index.ts exports z'],
  },
  {
    file: 'zod/index.ts',
    text: "export { z } from 'zod';\nexport type z = string;\n",
    found: ['zod/index.ts exports z'],
  },
  {
    file: 'zod/index.ts',
    text: "export type z = string;\nexport { z } from 'zod';\n",
    found: ['zod/index.ts exports z'],
  },
  {
    file: 'zod/index.ts',
    text: "export { z } from 'zod';\nexport interface z {}\n",
    found: ['zod/index.ts exports z'],
  },
  {
    file: 'zod/index.ts',
    text: "import { z } from 'zod';\ntype z = string;\nexport { z };\n",
    found: ['zod/index.ts exports z'],
  },
  {
    file: 'zod/index.ts',
    text: "export { z } from 'zod';\ndeclare module 'zod' {\n  export type z = string;\n}\n",
    found: ['zod/index.ts exports z'],
  },
  {
    file: 'zod/index.ts',
    text: "declare module 'zod' {\n  export type z = string;\n}\nexport { z } from 'zod';\n",
    found: ['zod/index.ts exports z'],
  },
  {
    file: 'zod/index.ts',
    text: "import { z } from 'zod';\nexport { z };\ndeclare module 'zod' {\n  export type z = string;\n}\n",
    found: ['zod/index.ts exports z'],
  },
  {
    file: 'zod/index.ts',
    text: "export { z } from 'zod';\n",
    beside: { 'zod/more.ts': "export {};\ndeclare module 'zod' {\n  export type z = string;\n}\n" },
    found: ['zod/index.ts exports z'],
  },
  {
    file: 'zod/index.ts',
    text: "export { z } from 'zod';\n",
    beside: {
      'zod/more.ts':
        "export {};\ndeclare module 'zod' {\n  export interface ZodType {\n    mark: true;\n  }\n}\n",
    },
    found: [],
  },
];

const source = sourceOf(ROOT);
const code = programOf(ROOT);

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

test('only node/ uses a name that only Node has, but a common global and its members', () => {
  assert.deepEqual(nodeNamesOf(ROOT, ADAPTER, COMMON_GLOBALS), []);
});

test('each import is a node: module, a library by its bare name, a path into its own directory, or #<directory>', () => {
  assert.deepEqual(disallowedImports(source.imports), []);
});

test('the code and proto/ import only a package package.json names as a dependency or a peer, and proto/ adx itself and its own files', () => {
  assert.deepEqual(unnamedPackages(source.imports, ROOT), []);
  const examples = importsIn(ROOT, PROTO, exampleFilesOf(ROOT));
  assert.notEqual(examples.length, 0);
  assert.deepEqual(unnamedPackages(examples, ROOT), []);
});

test('every directory with code has an index.ts', () => {
  assert.deepEqual(withoutIndex(source, ROOT), []);
});

test('every directory with code holds at most 15 jobs', () => {
  assert.deepEqual(tooManyJobs(source, ROOT), []);
});

test('no file named as a job is a part that only one file beside it imports', () => {
  assert.deepEqual(partsNamedAsJobs(source, ROOT), []);
});

test('every module-level constant stands in limits.ts or issues.ts', () => {
  assert.deepEqual(strayConstants(code.program, code.files, ROOT), []);
});

test('only the issues.ts of a directory calls code(), and no file uses it otherwise', () => {
  assert.notEqual(exportOf(code, join(ROOT, CODE.file), CODE.name), undefined);
  assert.deepEqual(strayCodes(code, ROOT), []);
});

test('a library enters a directory through one file, zod through *.schema.ts and rxjs through *.rxjs.ts', () => {
  assert.deepEqual(sharedLibraries(source.imports), []);
  assert.deepEqual(librariesOutsideParts(source.imports), []);
});

test('no file passes a library on by an export, but a part passes on types of its library, and a door its library', () => {
  assert.deepEqual(libraryExports(code, ROOT), []);
});

test('a door to a library exports exactly the names listed for it', () => {
  assert.deepEqual(doorExports(code, ROOT), []);
});

test('bin/ imports only #cli, and only imports and calls', () => {
  assert.deepEqual(binImports(source.imports), []);
  assert.deepEqual(decisionsOf(ROOT, BIN), []);
});

test('a test reaches the code through #<directory>, the build by path, and an internals test any file of the code', () => {
  assert.deepEqual(
    disallowedTestImports(importsIn(ROOT, 'tests', testFilesOf(ROOT)), source.directories),
    [],
  );
});

test('only bin/ imports cli/', () => {
  assert.deepEqual(cliImports(source.imports), []);
});

test('the repository holds no module file but .ts outside dist/ and node_modules/', () => {
  assert.deepEqual(unreadModules(ROOT), []);
});

test('names each import and Node name that crosses a boundary', () => {
  const root = tree(BROKEN);
  const found = sourceOf(root);
  const names = nodeNamesOf(root, ADAPTER, COMMON_GLOBALS);
  rmSync(root, { recursive: true });
  assert.deepEqual(features(found), ['brand-new', 'command', 'node', 'steps', 'unnamed']);
  assert.deepEqual(featureCrossings(found), [
    'command/list.mts imports ../steps/step.ts',
    'command/read.ts imports ../steps/step.ts',
    'node/load.ts imports ../tool/tool.ts',
    'node/load.ts imports ../steps/step.ts',
    'node/load.ts imports ../command/read.ts',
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
    'brand-new/a.ts imports node:os',
    'index.ts imports node:fs',
  ]);
  assert.deepEqual(
    found.imports.filter(i => i.spec === null).map(i => i.file),
    ['node/load.ts', 'node/load.ts', 'steps/step.ts'],
  );
  assert.deepEqual(
    names.map(n => `${n.file} uses ${n.name}`),
    [
      'core/alias.ts uses process',
      'core/alias.ts uses getBuiltinModule',
      'core/env.ts uses process',
      'core/env.ts uses env',
      'core/fs.ts uses process',
      'core/fs.ts uses getBuiltinModule',
      'core/hidden.ts uses process',
      'core/hidden.ts uses getBuiltinModule',
      'core/load.ts uses process',
      'core/load.ts uses getBuiltinModule',
      'core/taken.ts uses process',
      'core/typed.ts uses Buffer',
      'core/typed.ts uses NodeJS',
      'core/typed.ts uses Timeout',
      'core/web.ts uses platform',
      'core/web.ts uses unref',
      'core/web.ts uses close',
      'core/web.ts uses Buffer',
      'core/web.ts uses from',
      'core/web.ts uses __dirname',
      'core/web.ts uses dirname',
      'core/web.ts uses filename',
      'core/web.ts uses main',
      'core/web.ts uses nodeTiming',
      'core/web.ts uses eventLoopUtilization',
      'core/web.ts uses Console',
      'core/web.ts uses on',
      'core/web.ts uses __promisify__',
      'unnamed/b.ts uses process',
      'unnamed/b.ts uses argv',
    ],
  );
  const types = tree({
    'node/package.json': JSON.stringify({ name: '@types/node', types: 'index.d.ts' }),
    'node/index.d.ts': 'declare var process: { argv: string[] };\n',
  });
  const linked = tree({
    'tsconfig.json': JSON.stringify({
      compilerOptions: { module: 'nodenext', noEmit: true, types: ['node'], typeRoots: [types] },
      include: ['core'],
    }),
    'core/argv.ts': 'export const argv = process.argv;\n',
  });
  const linkedNames = nodeNamesOf(linked, ADAPTER, COMMON_GLOBALS);
  rmSync(linked, { recursive: true });
  rmSync(types, { recursive: true });
  assert.deepEqual(
    linkedNames.map(n => `${n.file} uses ${n.name}`),
    ['core/argv.ts uses process', 'core/argv.ts uses argv'],
  );
});

test('names each import the list does not allow, and each directory without index.ts', () => {
  const root = tree(BROKEN_DOORS);
  const absolute = join(root, 'core/answer.ts');
  writeFileSync(
    join(root, 'list/absolute.ts'),
    `import '${absolute}';\nimport 'file://${absolute}';\n`,
  );
  symlinkSync('../core', join(root, 'list/link'));
  symlinkSync('../../list/paged.ts', join(root, 'node_modules/linked/index.d.ts'));
  const found = sourceOf(root);
  const doorless = withoutIndex(found, root);
  rmSync(root, { recursive: true });
  assert.deepEqual(disallowedImports(found.imports), [
    'core/answer.ts imports #core',
    'index.ts imports ./list/paged.ts',
    `list/absolute.ts imports ${absolute}`,
    `list/absolute.ts imports file://${absolute}`,
    'list/exported.ts imports ../core/answer.ts',
    'list/lazy.ts imports ../core/answer.ts',
    'list/linked.ts imports ./link/answer.ts',
    'list/paged.ts imports ../core/answer.ts',
    'list/paged.ts imports #core/answer',
    'list/paged.ts imports path',
    'list/paged.ts imports ./missing.ts',
    'list/paged.ts imports ../index.ts',
    'list/typed.ts imports ../core/answer.ts',
    'node/write.ts imports @honeyglass/adx/node',
    'steps/step.ts imports #list',
    'steps/step.ts imports #nope',
    'steps/step.ts imports nope',
    'steps/step.ts imports linked',
  ]);
  assert.deepEqual(doorless, ['steps']);
});

test('names a directory over 15 jobs, counts every file but README.md, and all with.<option>.ts files as one job', () => {
  const root = tree(BROKEN_JOBS);
  const found = tooManyJobs(sourceOf(root), root);
  rmSync(root, { recursive: true });
  assert.deepEqual(found, ['over/ holds 16 jobs']);
});

test('names a file named as a job that only one file beside it imports', () => {
  const root = tree(BROKEN_PARTS);
  const found = partsNamedAsJobs(sourceOf(root), root);
  rmSync(root, { recursive: true });
  assert.deepEqual(found, ['read/clean.ts is imported only by read/documents.ts']);
});

test('names each constant outside limits.ts and issues.ts by its value, whatever its keyword', () => {
  const root = tree(BROKEN_CONSTANTS);
  const { program, files } = programOf(root);
  const found = strayConstants(program, files, root);
  rmSync(root, { recursive: true });
  assert.deepEqual(found, [
    'list/paged.ts NAME',
    'list/paged.ts GAP',
    'list/paged.ts KINDS',
    'list/paged.ts EPOCH',
    'list/paged.ts SIZES',
    'list/paged.ts ROLE',
    'list/paged.ts HALF',
    'list/paged.ts LETTERS',
    'list/paged.ts VAR',
    'list/paged.ts LET',
    'list/paged.ts KIND',
    'list/paged.ts TOP',
    'list/paged.ts FROZEN',
    'list/paged.ts DAY',
    'list/paged.ts CIRCLE',
    'list/paged.ts NOTHING',
    'list/paged.ts WRITES',
    'list/paged.ts ENDLESS',
    'list/paged.ts UNSET',
    'list/paged.ts TABLE',
    'list/paged.ts PATTERN',
    'list/paged.ts NONE',
    'list/paged.ts BIGGEST',
    'list/paged.ts ABSENT',
    'list/paged.ts Mode',
    'list/paged.ts Size',
    'list/paged.ts LARGE',
    'list/paged.ts KEPT',
    'list/paged.ts default',
  ]);
});

test('names each call of code() outside the issues.ts of a directory, and each other use of it', () => {
  const root = tree(BROKEN_CODES);
  const found = strayCodes(programOf(root), root);
  rmSync(root, { recursive: true });
  assert.deepEqual(found, [
    "bin/issues.ts code('BIN_TOO')",
    "bin/tool.ts code('BIN')",
    "issues.ts code('ROOT')",
    'list/awaited.ts code',
    "list/called.ts raise('VIA')",
    "list/deep/issues.ts code('DEEP')",
    'list/held.ts code',
    'list/issues.ts code',
    'list/issues.ts code(label)',
    'list/issues.ts code(name)',
    "list/issues.ts code('MADE_TOO')",
    "list/paged.ts code('LATE')",
    'list/param.ts code',
    "list/renamed.ts raise('OTHER')",
    'list/short.ts code',
    "list/space.ts core['code']('SPACE')",
    'list/taken.ts code',
  ]);
});

test('names a library two files of a directory import, zod or rxjs outside its part, and another library in a door', () => {
  const root = tree(BROKEN_LIBRARIES);
  const found = sourceOf(root).imports;
  rmSync(root, { recursive: true });
  assert.deepEqual(sharedLibraries(found), [
    'core/ imports rxjs in remote.rxjs.ts, remote.ts',
    'list/ imports zod in page.ts, zod.rxjs.ts',
    'list/ imports unbash in paged.ts, steps.ts',
  ]);
  assert.deepEqual(librariesOutsideParts(found), [
    'core/remote.ts imports rxjs',
    'list/page.ts imports zod',
    'list/zod.rxjs.ts imports zod',
    'utils/index.ts imports unbash',
    'utils/index.ts imports zod',
    'zod/index.ts imports unbash',
  ]);
});

test('names each file that passes a library on by an export, but a part that passes on types of its library, and a door its library', () => {
  const root = tree(BROKEN_EXPORTS);
  const outside = mkdtempSync(join(tmpdir(), 'adx-layout-'));
  renameSync(join(root, 'node_modules/@honeyglass/utils'), join(outside, 'utils'));
  symlinkSync(join(outside, 'utils'), join(root, 'node_modules/@honeyglass/utils'));
  const found = libraryExports(programOf(root), root);
  rmSync(root, { recursive: true });
  rmSync(outside, { recursive: true });
  assert.deepEqual(found, [
    'core/held.ts exports @honeyglass/utils',
    'core/lookalike.ts exports unbash',
    'core/of.rxjs.ts exports rxjs',
    'core/other.ts exports @honeyglass/utils',
    'core/passed.ts exports @honeyglass/utils',
    'core/refusal.ts exports @honeyglass/utils',
    'core/schema.ts exports zod',
    'core/shape.schema.ts exports zod',
    'core/typed.schema.ts exports zod',
    'core/values.rxjs.ts exports rxjs',
    'core/wrong.rxjs.ts exports zod',
    'core/zod.schema.ts exports zod',
    'list/base.ts exports unbash',
    'list/both.schema.ts exports zod',
    'list/boxed.ts exports zod',
    'list/called.ts exports unbash',
    'list/copy.schema.ts exports zod',
    'list/destructured.schema.ts exports zod',
    'list/either.schema.ts exports zod',
    'list/expression.ts exports unbash',
    'list/field.ts exports zod',
    'list/form.ts exports zod',
    'list/frozen.ts exports zod',
    'list/held.schema.ts exports unbash',
    'list/held.ts exports unbash',
    'list/images.ts exports @honeyglass/utils',
    'list/imported.ts exports unbash',
    'list/inner.ts exports unbash',
    'list/kept.schema.ts exports zod',
    'list/kind.ts exports unbash',
    'list/lazy.schema.ts exports zod',
    'list/listed.schema.ts exports zod',
    'list/loose.ts exports zod',
    'list/many.schema.ts exports zod',
    'list/many.ts exports zod',
    'list/member.schema.ts exports zod',
    'list/module.schema.ts exports zod',
    'list/name.schema.ts exports zod',
    'list/namespace.ts exports unbash',
    'list/options.ts exports unbash',
    'list/out.schema.ts exports zod',
    'list/out.ts exports zod',
    'list/photo.schema.ts exports zod',
    'list/promised.ts exports zod',
    'list/render.types.ts exports unbash',
    'list/returned.ts exports zod',
    'list/run.ts exports unbash',
    'list/same.ts exports zod',
    'list/script.ts exports unbash',
    'list/shaped.ts exports unbash',
    'list/shapes.d.ts exports unbash',
    'list/signed.schema.ts exports zod',
    'list/size.schema.ts exports zod',
    'list/space.schema.ts exports zod',
    'list/space.ts exports unbash',
    'list/static.ts exports zod',
    'list/sure.schema.ts exports zod',
    'list/taken.schema.ts exports zod',
    'list/value.schema.ts exports zod',
    'list/value.ts exports unbash',
    'list/words.ts exports unbash',
    'list/wrap.ts exports unbash',
    'list/wrapped.schema.ts exports zod',
    'list/wrapped.ts exports unbash',
    'utils/index.ts exports unbash',
    'utils/passed.ts exports @honeyglass/utils',
    'zod/index.ts exports unbash',
    'zod/passed.ts exports zod',
  ]);
});

test('names each export of a door that its list does not hold, and each listed name it lacks', () => {
  for (const { file, text, beside, found } of DOORS) {
    const doors = { ...HANDED, [file]: text, ...beside };
    const root = tree({ ...config(['utils', 'zod']), ...LIBRARIES, ...doors });
    const exported = doorExports(programOf(root), root);
    rmSync(root, { recursive: true });
    assert.deepEqual(exported, found, `${file}: ${text}`);
  }
});

test('names each import of bin/ but #cli, each statement of bin/ that decides, and each import of cli/ from elsewhere', () => {
  const root = tree(BROKEN_BIN);
  const found = sourceOf(root);
  const decisions = decisionsOf(root, BIN);
  rmSync(root, { recursive: true });
  assert.deepEqual(binImports(found.imports), [
    'bin/tool.ts imports #node',
    'bin/tool.ts imports #tool',
    'bin/tool.ts imports #kit',
  ]);
  assert.deepEqual(
    decisions.map(d => `${d.file} runs ${d.text}`),
    [
      'bin/tool.ts runs if (ready) await main();',
      'bin/tool.ts runs ready && main();',
      'bin/tool.ts runs await main(ready ?? other);',
      'bin/tool.ts runs main().then(main);',
      'bin/tool.ts runs main().catch(handler);',
      'bin/tool.ts runs await main(`${ready}`);',
    ],
  );
  assert.deepEqual(cliImports(found.imports), [
    'kit/run.ts imports #cli',
    'tool/call.ts imports #cli',
  ]);
});

test('names each import of a test or a fake that the list of the tests does not allow', () => {
  const root = tree(BROKEN_TESTS);
  symlinkSync('../../core', join(root, 'tests/utils/link'));
  symlinkSync('../../list/paged.ts', join(root, 'node_modules/linked/index.d.ts'));
  const absolute = join(root, 'core/answer.ts');
  writeFileSync(join(root, 'tests/api/paths.api.spec.ts'), `import '${absolute}';\n`);
  writeFileSync(join(root, 'tests/internals/answer.internals.spec.ts'), `import '${absolute}';\n`);
  const found = sourceOf(root);
  const imports = importsIn(root, 'tests', testFilesOf(root));
  rmSync(root, { recursive: true });
  assert.deepEqual(disallowedTestImports(imports, found.directories), [
    'mocks/server.mock.ts imports ../tests/utils/x.ts',
    'mocks/server.mock.ts imports ../core/answer.ts',
    'tests/api/list.api.spec.ts imports fs',
    'tests/api/list.api.spec.ts imports nope',
    'tests/api/list.api.spec.ts imports #core/answer',
    'tests/api/list.api.spec.ts imports #list',
    'tests/api/list.api.spec.ts imports ../../core/answer.ts',
    'tests/api/list.api.spec.ts imports ../../index.ts',
    'tests/api/list.api.spec.ts imports ../../proto/x.ts',
    'tests/api/list.api.spec.ts imports ../utils/link/answer.ts',
    'tests/api/list.api.spec.ts imports linked',
    'tests/api/load.api.spec.ts imports null',
    'tests/api/load.api.spec.ts imports ../../core/answer.ts',
    `tests/api/paths.api.spec.ts imports ${absolute}`,
    'tests/e2e/list.e2e.spec.ts imports ../../list/paged.ts',
    `tests/internals/answer.internals.spec.ts imports ${absolute}`,
    'tests/internals/paged.internals.spec.ts imports ../../proto/x.ts',
    'tests/internals/paged.internals.spec.ts imports null',
    'tests/utils/x.ts imports ../../core/answer.ts',
  ]);
});

test('names each import of a package that package.json names as a dev dependency alone or not at all, each path of proto/ that leaves it, and each package left by ..', () => {
  const root = tree(BROKEN_PACKAGES);
  symlinkSync('../tests/x.ts', join(root, 'proto/linked.ts'));
  const inCode = unnamedPackages(sourceOf(root).imports, root);
  const inExamples = unnamedPackages(importsIn(root, PROTO, exampleFilesOf(root)), root);
  rmSync(root, { recursive: true });
  assert.deepEqual(inCode, [
    'core/answer.ts imports zod-test-only',
    'core/answer.ts imports zod-test-only/v4/core',
    'core/answer.ts imports @types/node/fs',
    'core/answer.ts imports nowhere',
    'core/answer.ts imports missing',
    'core/answer.ts imports @honeyglass/adx',
    'core/answer.ts imports zod/../zod-test-only/index.js',
    'core/answer.ts imports zod/../zod-test-only/index.js',
    'core/answer.ts imports @honeyglass/adx/../../zod-test-only/index.js',
    'core/answer.ts imports uninstalled',
  ]);
  assert.deepEqual(inExamples, [
    'proto/friends.ts imports zod-test-only',
    'proto/friends.ts imports @types/node/fs',
    'proto/friends.ts imports @honeyglass/other',
    'proto/friends.ts imports nowhere',
    'proto/friends.ts imports missing',
    'proto/friends.ts imports zod-test-only',
    'proto/friends.ts imports ../node_modules/zod-test-only/index.js',
    'proto/friends.ts imports ../core/index.ts',
    'proto/friends.ts imports ../tests/x.ts',
    'proto/friends.ts imports ./linked.ts',
    'proto/friends.ts imports ./absent.ts',
    'proto/friends.ts imports #core',
    'proto/friends.ts imports @honeyglass/adx/../../zod-test-only/index.js',
    'proto/friends.ts imports @honeyglass/adx/../../zod-test-only/index.js',
    'proto/friends.ts imports @honeyglass/adx/../../../core/index.ts',
    'proto/friends.ts imports zod/../zod-test-only/index.js',
    'proto/friends.ts imports uninstalled',
    'proto/friends.ts imports uninstalled/../zod-test-only/index.js',
    'proto/friends.ts imports null',
  ]);
});

test('names each module file but .ts outside dist/ and node_modules/, a link by its name', () => {
  const root = tree(BROKEN_MODULES);
  symlinkSync('../kit/run.ts', join(root, 'bin/linked.js'));
  const found = unreadModules(root);
  rmSync(root, { recursive: true });
  assert.deepEqual(found, [
    'bin/linked.js',
    'bin/tool.js',
    'c.mts',
    'kit/run.mjs',
    'tests/a.cjs',
    'tool/d.cts',
  ]);
});

test('names a tsconfig.json it cannot read', () => {
  const root = tree({ 'index.ts': 'export {};\n' });
  const found = sourceOf(root);
  rmSync(root, { recursive: true });
  assert.equal(found.issues.length, 1);
  assert.match(found.issues[0] ?? '', /^Cannot read file '.*tsconfig\.json'/);
});

test('diagnosticsOf refuses a file whose package has no tsconfig.json, past one outside it, and one whose tsconfig.json has errors', () => {
  const outside = thrownBy({
    'tsconfig.json': '{}',
    'hello/package.json': '{}',
    'hello/case.types.ts': 'export {};\n',
  });
  const broken = thrownBy({
    'package.json': '{}',
    'tsconfig.json': JSON.stringify({ compilerOptions: { module: 'nowhere' } }),
    'hello/case.types.ts': 'export {};\n',
  });
  assert.match(
    outside,
    /^Error: no tsconfig\.json stands in the package of .*case\.types\.ts, from .*hello up to .*hello$/,
  );
  assert.match(
    broken,
    /^Error: the tsconfig\.json of the package of .*case\.types\.ts has errors: .*module/,
  );
});

function thrownBy(files: Record<string, string>) {
  const root = tree(files);
  try {
    diagnosticsOf(join(root, 'hello', 'case.types.ts'));
    return 'nothing';
  } catch (error) {
    return String(error);
  } finally {
    rmSync(root, { recursive: true });
  }
}

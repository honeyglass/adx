import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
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

/** The program behind "bin", which takes over the signals of its process. */
const CLI = 'cli';

/**
 * The directories that combine features: cli/ for "bin", and tool/ and kit/ behind "exports".
 *
 * layout.md names cli/ and the doors so; any other directory with code, but core/ and bin/, is a
 * feature.
 */
const SHELL = new Set([CLI, 'tool', 'kit']);

/** The directory of the programs package.json names under "bin": no feature, imported by none. */
const BIN = 'bin';

/** The adapter: the one directory that may import a module of Node or use a name only Node has. */
const ADAPTER = 'node';

/**
 * The globals of WinterTC's Minimum Common Web API, open to every directory though only Node's
 * types declare them where TypeScript's lib has no DOM: a definition, the index of section 5 of
 * https://min-common-api.proposal.wintertc.org/ (Draft, 31 July 2026, read 2026-12-09), each name
 * written without globalThis. and (). A dotted name opens one member. Only the person adds to it.
 */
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

/**
 * The other files Node runs as modules besides .ts, as Node's docs on modules and on type
 * stripping name them. adx writes .ts only, and the reader compiles only .ts.
 */
const OTHER_MODULES = ['.js', '.mjs', '.cjs', '.mts', '.cts'];

/** The fakes of the tests, which a test reaches by path: mocks/ has no door. */
const MOCKS = 'mocks';

/** The build, which a test reaches by path or through the package's own name. */
const DIST = 'dist';

/** The tests that reach the code past its doors, by path. */
const INTERNALS = 'tests/internals/';

/** The most jobs a directory holds; a directory over it is cut by feature. */
const JOBS = 15;

/** The files the rule names in every directory: they count as no job, and none is a part. */
const FIXED = new Set(['index', 'issues', 'limits']);

/** The function that declares an error code: the export `name` of `file`. */
const CODE = { file: 'core/code.ts', name: 'code' };

/** The literals of ECMAScript, the smallest parts a constant is made of. */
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

/**
 * The properties of the global object that no code can write, as ECMAScript 2024 section 19.1
 * defines them: a constant may be made of them as of a literal, so [undefined, false] is one.
 */
const READ_ONLY_GLOBALS = new Set(['Infinity', 'NaN', 'undefined']);

/**
 * The members of Math in ECMAScript 2024, section 21.3, past Math.random: each gives the same
 * value for the same arguments.
 */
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

/**
 * The built-ins of the language that make a constant of constants, called, as the tag of a template
 * or read: each gives the same value for the same arguments and changes nothing. Any other
 * built-in makes none, such as Date.now or Math.random. Only the person adds to this list.
 */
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

/**
 * The methods that change the object they are called on, as the ECMAScript specification
 * defines them for Set (add, delete, clear), Map (set, delete, clear) and Array (push, pop, shift,
 * unshift, splice, sort, reverse, fill, copyWithin). A binding called with one is no constant.
 */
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

/**
 * The libraries that enter only through a part of one kind: zod through <job>.schema.ts files,
 * rxjs through <job>.rxjs.ts files. Such a part may also name a type of its library in a type alias
 * or an interface it exports, the one way that type leaves it. Only the person adds to this list.
 */
const LIBRARY_PARTS = new Map([
  ['zod', 'schema'],
  ['rxjs', 'rxjs'],
]);

/**
 * The binary operators besides the assignments that yield one of their operands, as ECMAScript
 * defines them: &&, ||, ?? and the comma. Every other binary operator yields a primitive.
 */
const PASSING = new Set([
  ts.SyntaxKind.AmpersandAmpersandToken,
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.QuestionQuestionToken,
  ts.SyntaxKind.CommaToken,
]);

/** The most levels refersToLibrary walks into a type; a deeper type counts as undecided. */
const TYPE_DEPTH = 12;

/**
 * The flags of a type the checker cannot decide: any, unknown, and a conditional, an indexed
 * access, a substitution or a keyof, which a generic leaves open until it is instantiated.
 */
const UNDECIDED =
  ts.TypeFlags.Any |
  ts.TypeFlags.Unknown |
  ts.TypeFlags.Conditional |
  ts.TypeFlags.IndexedAccess |
  ts.TypeFlags.Substitution |
  ts.TypeFlags.Index;

/** The library that may enter every file, as layout.md names it. */
const UTILS = '@honeyglass/utils/ts';

/**
 * The library classes an exported class declaration may extend: errors.md requires every thrown
 * error to be a RefusalError. Any other library class passed on so is refused. Only the person
 * adds to this list.
 */
const BASE_CLASSES = [{ library: '@honeyglass/utils', name: 'RefusalError' }];

// Each import of one directory that reaches a directory outside the allowed ones, itself among them.
function crossings(imports: Import[], directory: string, allowed: Set<string>) {
  return imports
    .filter(i => i.from === directory)
    .filter(i => i.to !== null && allowed.has(i.to) === false)
    .map(i => `${i.file} imports ${i.spec}`);
}

// Every directory with code but the root and bin/: the directories layout.md's rules for files
// speak of.
function codeDirectories(source: Source) {
  return source.directories.filter(name => name !== '' && name !== BIN);
}

// Every directory with code that is neither core/, the shell, bin/, nor the root files.
function features(source: Source) {
  return codeDirectories(source)
    .filter(name => SHELL.has(name) === false)
    .filter(name => name !== 'core');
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
// where it may stand; a library passes by its name, and the checks of libraries decide where.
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

// Each import of bin/ but #cli: a program calls cli/ and nothing else.
function binImports(imports: Import[]) {
  return imports
    .filter(i => i.from === BIN && i.spec !== `#${CLI}`)
    .map(i => `${i.file} imports ${i.spec}`);
}

// Each import of cli/ from outside it and bin/, so the signals of a test's process never reach a
// door or a feature.
function cliImports(imports: Import[]) {
  return imports
    .filter(i => i.to === CLI && i.from !== CLI && i.from !== BIN)
    .map(i => `${i.file} imports ${i.spec}`);
}

// A bare specifier, as Node names one: no relative or absolute path, no # import and no URL.
const isBare = (spec: string) => /^[./#]/.test(spec) === false && URL.canParse(spec) === false;

// Every .ts file of tests/ and mocks/, by its path from the root.
function testFilesOf(root: string) {
  return ['tests', MOCKS]
    .filter(directory => existsSync(join(root, directory)))
    .flatMap(directory => filesOf(root, directory))
    .filter(file => file.endsWith('.ts'))
    .sort();
}

// Each import of tests/ or mocks/ the list of the tests does not allow; code holds the directories
// with code, '' for the root.
function disallowedTestImports(imports: Import[], code: string[]) {
  return imports
    .filter(i => allowedInTests(i, code) === false)
    .map(i => `${i.file} imports ${i.spec}`);
}

// The list of the tests: a node: module; a library by its bare name, or the package's own name,
// which reaches dist/; a relative path into the own directory, mocks/ or dist/; #<directory>
// reaching its index.ts; and from an internals test, a relative path to any file of the code.
function allowedInTests({ file, from, spec, target, to }: Import, code: string[]) {
  if (spec === null) return false;
  if (target === null) return spec.startsWith('node:') && isBuiltin(spec);
  if (isBare(spec)) return to === null || to === DIST;
  if (spec.startsWith('#')) return spec === `#${to}` && target === `${to}/index.ts`;
  if (spec.startsWith('.') === false || to === null) return false;
  if (to === from || to === MOCKS || to === DIST) return true;
  return file.startsWith(INTERNALS) && code.includes(to);
}

// Each directory with code that has no index.ts, which #<directory> resolves to.
function withoutIndex(source: Source, root: string) {
  return codeDirectories(source).filter(name => existsSync(join(root, name, 'index.ts')) === false);
}

// Each directory with code that holds more jobs than the rule allows.
function tooManyJobs(source: Source, root: string) {
  return codeDirectories(source)
    .map(name => ({ name, jobs: jobsOf(root, name) }))
    .filter(directory => directory.jobs.length > JOBS)
    .map(directory => `${directory.name}/ holds ${directory.jobs.length} jobs`);
}

// The part of each file name before its first dot, so all with.<option>.ts files are one job. A
// name with nothing before that dot, such as .DS_Store, names no job, and README.md describes the
// files and is none of them.
function jobsOf(root: string, directory: string) {
  const names = filesOf(root, directory).map(path => path.slice(directory.length + 1));
  const counted = names.filter(name => {
    const file = basename(name);
    return file !== 'README.md' && file.startsWith('.') === false;
  });
  const jobs = new Set(counted.map(name => name.split('.')[0] ?? ''));
  return [...jobs].filter(job => FIXED.has(job) === false);
}

// Each file named as a job, <job>.ts, that only one other file of its directory imports: a part,
// which the rule names <job>.<kind>.ts. The door stands for the callers outside.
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

// Each module file of another kind than .ts below the root but dist/ and node_modules/: no check
// reads it, so it is refused.
function unreadModules(root: string) {
  return filesOf(root, '')
    .filter(file => OTHER_MODULES.some(kind => file.endsWith(kind)))
    .sort();
}

// Every file below a directory, by its path from the root; a link counts as a file by its own name.
function filesOf(root: string, directory: string): string[] {
  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap(entry => {
    const path = directory === '' ? entry.name : `${directory}/${entry.name}`;
    if (entry.isDirectory() === false) return [path];
    return skipped(path, entry.name) ? [] : filesOf(root, path);
  });
}

// dist/ at the root is the build, node_modules/ anywhere the installed packages, .git/ git's own.
const skipped = (path: string, name: string) =>
  path === 'dist' || name === 'node_modules' || name === '.git';

// A path from the root with /, as the answers show it.
const fileOf = (root: string, path: string) => relative(root, path).split(sep).join('/');

// The top-level directory of a path from the root, '' for a file at the root.
const directoryOf = (path: string) => (path.includes('/') ? (path.split('/')[0] ?? '') : '');

// Each module-level constant of a directory with code outside its limits.ts and issues.ts; the root
// and bin/ hold no constants of their own.
function strayConstants(program: ts.Program, files: string[], root: string) {
  const context = { program, changed: changedOf(program, files) };
  return files
    .map(path => ({ path, file: fileOf(root, path) }))
    .filter(({ file }) => ['', BIN].includes(directoryOf(file)) === false)
    .filter(({ file }) => ['limits.ts', 'issues.ts'].includes(basename(file)) === false)
    .flatMap(({ path, file }) => constantsOf(context, path).map(name => `${file} ${name}`));
}

// Each use of the function CODE names but a call that runs once, as the issues.ts of a directory
// with code loads, by its call or the expression it stands in. Such a call declares the directory's
// error codes; any other declares one outside it, and any other use, such as const make = code or
// a function that calls code(), lets any file declare one.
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

// The symbol a module exports under a name, past its aliases; undefined where the module or the
// name is missing.
function exportOf(code: Project, path: string, name: string) {
  const checker = code.program.getTypeChecker();
  const source = code.program.getSourceFile(path);
  const module = source === undefined ? undefined : checker.getSymbolAtLocation(source);
  const exported = module === undefined ? [] : checker.getExportsOfModule(module);
  const symbol = exported.find(found => found.name === name);
  return symbol === undefined ? undefined : aliasedOf(code.program, symbol);
}

// Whether a node uses the value of a symbol: a name, or the string of x['name'], that the checker
// resolves to it past every alias, so an import under another name counts too, and so does a name
// taken out of an object, as in const { code } = core. A name in an import or an export only
// passes it on, one in a type runs nothing, and the name of its declaration, as code in
// export function code(), uses nothing.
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

// Whether a name stands in an import or an export.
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

// The expression a name stands for: the name, or the member it names, as core.code or
// core['code'].
function referenceOf(node: ts.Node): ts.Node {
  const parent = node.parent;
  const member =
    (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
    (ts.isElementAccessExpression(parent) && parent.argumentExpression === node);
  return member ? parent : node;
}

// The call whose callee a name is, as in code('X') or core.code('X'); undefined for any other use.
function callOf(node: ts.Node) {
  const reference = referenceOf(node);
  const call = reference.parent;
  return ts.isCallExpression(call) && call.expression === reference ? call : undefined;
}

// Whether a function or a class encloses a call, which then runs each time it is called or made.
const enclosed = (call: ts.Node) =>
  ts.findAncestor(call.parent, node => ts.isFunctionLike(node) || ts.isClassLike(node)) !==
  undefined;

// Whether a file is the issues.ts of a directory with code, which the root and bin/ are not.
function inIssues(file: string) {
  const directory = directoryOf(file);
  return ['', BIN].includes(directory) === false && file === `${directory}/issues.ts`;
}

/** The program, and the declaration of each binding the program changes after it. */
type Context = { program: ts.Program; changed: Set<ts.Node> };

// The names of a file's module-level bindings whose value is a constant.
function constantsOf(context: Context, path: string) {
  const source = context.program.getSourceFile(path);
  return (source?.statements ?? [])
    .flatMap(statement => bindingsOf(statement))
    .filter(binding => moduleConstant(context, binding, new Set()))
    .map(binding => (ts.isExportAssignment(binding) ? 'default' : binding.name.getText(source)));
}

// The module-level bindings of one statement: each declaration of a const, let or var, the value
// of export default, and an enum.
function bindingsOf(
  statement: ts.Statement,
): (ts.VariableDeclaration | ts.ExportAssignment | ts.EnumDeclaration)[] {
  if (ts.isVariableStatement(statement)) return [...statement.declarationList.declarations];
  if (ts.isExportAssignment(statement) && statement.isExportEquals !== true) return [statement];
  if (ts.isEnumDeclaration(statement)) return [statement];
  return [];
}

// A binding at the top of a file of the code whose value is a constant, whatever its keyword: made
// only of literals, other constants and the pure built-ins, and never changed after it; an enum
// whose every member is one, and a member of such an enum by its own value. A value a function of
// adx, a library or Node makes is none. `seen` holds the bindings on the way here, so a cycle ends
// as no constant.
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

// The declarations one binding statement makes: itself, or each name a destructuring takes.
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

// The declaration of every binding the code changes after it, in any of its files: written again,
// a member written or deleted, or a method called on it that changes the object.
function changedOf(program: ts.Program, files: string[]) {
  const checker = program.getTypeChecker();
  const changes = files
    .flatMap(path => nodesOf(program.getSourceFile(path)))
    .flatMap(node => (ts.isIdentifier(node) ? changedBy(program, checker, node) : []));
  return new Set<ts.Node>(changes);
}

// The declarations a name changes: its own binding when the name is written, or the binding a
// member chain from the name changes. Through a namespace, as in core.LIST.push(1), that is the
// binding of the first member.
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

// The outermost member access a chain from one name reaches, such as V.items.push for V.
function memberTop(node: ts.Node): ts.Node {
  const parent = node.parent;
  const member = ts.isPropertyAccessExpression(parent) || ts.isElementAccessExpression(parent);
  return member && parent.expression === node ? memberTop(parent) : node;
}

// The member a property access names, or the string of x['name']; undefined for any other node.
function memberOf(node: ts.Node) {
  if (ts.isPropertyAccessExpression(node)) return node.name;
  const named = ts.isElementAccessExpression(node) && ts.isStringLiteral(node.argumentExpression);
  return named ? node.argumentExpression : undefined;
}

// Whether a member chain changes the object it starts from: it is written or deleted, or it
// calls a method that changes its object.
function throughMember(top: ts.Node) {
  const parent = top.parent;
  if (written(top) || ts.isDeleteExpression(parent)) return true;
  const method = memberOf(top)?.text ?? '';
  return ts.isCallExpression(parent) && parent.expression === top && MUTATING.has(method);
}

// The binding a name stands for; in { name } that is the variable, not the property.
function valueSymbolOf(checker: ts.TypeChecker, node: ts.Node) {
  const shorthand = ts.isShorthandPropertyAssignment(node.parent) && node.parent.name === node;
  if (shorthand) return checker.getShorthandAssignmentValueSymbol(node.parent);
  return checker.getSymbolAtLocation(node);
}

// Whether a name or a member stands where a value is written to it.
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

// A node through which a destructuring assignment reaches the names it writes.
function destructuring(node: ts.Node) {
  const list = ts.isArrayLiteralExpression(node) || ts.isObjectLiteralExpression(node);
  const spread = ts.isSpreadElement(node) || ts.isSpreadAssignment(node);
  return (
    list || spread || ts.isShorthandPropertyAssignment(node) || ts.isParenthesizedExpression(node)
  );
}

const assignment = (kind: ts.SyntaxKind) =>
  kind >= ts.SyntaxKind.FirstAssignment && kind <= ts.SyntaxKind.LastAssignment;

// Whether an expression holds only literals, constants and pure built-ins of constants.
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

// undefined, NaN or Infinity of the global object, never a binding of the code that takes the name.
function readOnlyGlobal(program: ts.Program, node: ts.Node) {
  if (ts.isIdentifier(node) === false || READ_ONLY_GLOBALS.has(node.text) === false) return false;
  const declarations = program.getTypeChecker().getSymbolAtLocation(node)?.declarations ?? [];
  return declarations.every(d => program.isSourceFileDefaultLibrary(d.getSourceFile()));
}

// A call of a pure built-in with at least one argument, each a constant. With none, a built-in
// makes a value of the moment, such as new Date(), or an empty container a file fills.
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

// x.y is a constant when x is one, when x names a module and its export y is one, when y is a
// member of an enum that is one by its own value, as Size.S within Size, or when x.y is a pure
// built-in itself; never by what a member of any other object is declared as.
function memberConstant(context: Context, node: ts.PropertyAccessExpression, seen: Set<ts.Node>) {
  const { program } = context;
  if (madeOfConstants(context, node.expression, seen)) return true;
  if (PURE.has(builtInOf(program, node) ?? '')) return true;
  const member = program.getTypeChecker().getSymbolAtLocation(node.name);
  const enumMember = ((member?.flags ?? 0) & ts.SymbolFlags.EnumMember) !== 0;
  const declared = moduleOf(program, node.expression) || enumMember;
  return declared && declaredConstant(context, member, seen);
}

// The dotted name of a global of the language, such as Date or Math.max; undefined for any other
// expression, and for a name a binding of the code or a library takes.
function builtInOf(program: ts.Program, node: ts.Expression): string | undefined {
  if (ts.isIdentifier(node)) return global(program, node) ? node.text : undefined;
  if (ts.isPropertyAccessExpression(node) === false) return undefined;
  const object = builtInOf(program, node.expression);
  return object === undefined ? undefined : `${object}.${node.name.text}`;
}

// A name TypeScript's own lib declares, and nothing but declaration files beside it, or one the
// checker declares itself, such as globalThis.
function global(program: ts.Program, node: ts.Identifier) {
  const symbol = program.getTypeChecker().getSymbolAtLocation(node);
  const declarations = symbol?.declarations ?? [];
  if (symbol !== undefined && declarations.length === 0) return true;
  const lib = declarations.some(d => program.isSourceFileDefaultLibrary(d.getSourceFile()));
  return lib && declarations.every(d => d.getSourceFile().isDeclarationFile);
}

// Whether an expression names a module, as `import * as core from '#core'` does.
function moduleOf(program: ts.Program, node: ts.Expression) {
  const symbol = ts.isIdentifier(node)
    ? program.getTypeChecker().getSymbolAtLocation(node)
    : undefined;
  const target = symbol === undefined ? undefined : aliasedOf(program, symbol);
  return target !== undefined && (target.flags & ts.SymbolFlags.Module) !== 0;
}

// A name of a constant: a binding of the code whose value is a constant, reached through every
// import and re-export.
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

// The library an import names: its scope and name, such as @honeyglass/utils for its /ts.
function libraryOf(spec: string) {
  const parts = spec.split('/');
  return (spec.startsWith('@') ? parts.slice(0, 2) : parts.slice(0, 1)).join('/');
}

// Each import that reaches a library, by its bare name.
function libraryImports(imports: Import[]) {
  return imports.filter(i => i.spec !== null && i.target !== null && i.to === null);
}

// Each library that more than one file of a directory imports; zod in *.schema.ts files and
// @honeyglass/utils/ts are the exceptions of the rule.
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

// Each import of zod or rxjs from a file that is no part of its kind.
function librariesOutsideParts(imports: Import[]) {
  return libraryImports(imports)
    .filter(i => partFor(libraryOf(i.spec ?? ''), i.file) === false)
    .map(i => `${i.file} imports ${i.spec}`);
}

// Whether a file may take a library: always, unless the library enters through a part of one
// kind, such as zod through a <job>.schema.ts file.
function partFor(library: string, file: string) {
  const kind = LIBRARY_PARTS.get(library);
  return kind === undefined || file.endsWith(`.${kind}.ts`);
}

// Each library a file passes on by an export, types included, so its API would enter the files
// that import that one; a part of a library's kind may pass on its library's types in a type alias
// or an interface, and a class declaration may extend a class that BASE_CLASSES lists.
function libraryExports(code: Project, root: string) {
  const checker = code.program.getTypeChecker();
  return code.files.flatMap(path => {
    const source = code.program.getSourceFile(path);
    const module = source === undefined ? undefined : checker.getSymbolAtLocation(source);
    const exports = module === undefined ? [] : checker.getExportsOfModule(module);
    const libraries = exports.flatMap(symbol => libraryOfName(code, symbol, new Set()) ?? []);
    return [...new Set(libraries)].map(library => `${fileOf(root, path)} exports ${library}`);
  });
}

// The library a name passes on: the library it comes from, followed alias by alias, or the library
// any other declaration of it holds, a .d.ts file of the tree's included; `seen` holds the
// declarations on the way, so a cycle ends.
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

// A symbol followed alias by alias to its declaration.
function followed(code: Project, symbol: ts.Symbol): ts.Symbol | undefined {
  if ((symbol.flags & ts.SymbolFlags.Alias) === 0) return symbol;
  const next = code.program.getTypeChecker().getImmediateAliasedSymbol(symbol);
  return next === undefined ? undefined : followed(code, next);
}

// The library declarations lie in, by the package code.libraries names for their file, past
// Node's own types, which the checks of Node decide on.
function libraryIn(code: Project, declarations: ts.Node[]) {
  const library = declarations
    .map(declaration => code.libraries.get(declaration.getSourceFile().fileName))
    .find(found => found !== undefined);
  return library === '@types/node' ? undefined : library;
}

// The library an own declaration passes on: anywhere in the types of an alias or an interface, as
// a type an interface extends, or in any other declaration as a value anywhere, as typeof a value
// anywhere, such as in the type of a variable or a signature, and as what a namespace exports. A
// declaration of the platform passes none: the checks of Node decide on Node's.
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

// The library typeof passes on anywhere in a declaration: a library value's type, which no part
// names as its own; a library type named in a signature stays the declaration's, as in
// isSchema(value: unknown, as: z.ZodType).
function libraryQueried(code: Project, node: ts.Node, seen: Set<ts.Node>) {
  const file = node.getSourceFile().fileName;
  return nodesOf(node)
    .filter(found => typeReferenceOf(found)?.type === false)
    .map(found => libraryNamed(code, found, file, seen))
    .find(library => library !== undefined);
}

// The whole declaration a name stands in: the variable or parameter a destructured name comes
// from, with its type, and any other declaration itself.
function wholeOf(declaration: ts.Node): ts.Node {
  return ts.isBindingElement(declaration)
    ? ts.walkUpBindingElementsAndPatterns(declaration)
    : declaration;
}

// The library what a namespace exports passes on, each export read as a name of its own.
function libraryInNamespace(code: Project, declaration: ts.Node, seen: Set<ts.Node>) {
  if (ts.isModuleDeclaration(declaration) === false) return undefined;
  const checker = code.program.getTypeChecker();
  const namespace = checker.getSymbolAtLocation(declaration.name);
  const exported = namespace === undefined ? [] : checker.getExportsOfModule(namespace);
  return exported
    .map(symbol => libraryOfName(code, symbol, seen))
    .find(library => library !== undefined);
}

// The library a type passes on, read at every depth with its type arguments and members: typeof a
// library value, a library type named anywhere, or what an own name it names passes on. In a part
// of a library, that library's types are the part's own, as z.ZodType or z.output<typeof Answer>
// in a *.schema.ts file, but typeof a value of it never is, as typeof z.
function libraryInType(code: Project, node: ts.Node, seen: Set<ts.Node>) {
  const file = node.getSourceFile().fileName;
  return nodesOf(node)
    .map(found => libraryNamed(code, found, file, seen))
    .find(library => library !== undefined);
}

// The library one type node of a file names, by the name it refers to; undefined for a node that
// refers to none.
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

// The name a type node refers to, and whether it names a type rather than a value: a type
// reference, typeof, and import('…') with or without typeof.
function typeReferenceOf(node: ts.Node) {
  if (ts.isTypeReferenceNode(node)) return { name: lastOf(node.typeName), type: true };
  if (ts.isTypeQueryNode(node)) return { name: lastOf(node.exprName), type: false };
  if (ts.isImportTypeNode(node) === false) return undefined;
  const module = ts.isLiteralTypeNode(node.argument) ? node.argument.literal : node.argument;
  const name = node.qualifier === undefined ? module : lastOf(node.qualifier);
  return { name, type: node.isTypeOf === false };
}

// The part of an own declaration that holds its value: the initializer of a const, let or var,
// the whole value a destructured name comes from, the expression of export default, and any other
// declaration whole, such as a function with its body, a class with its members or a namespace.
function valueOf(declaration: ts.Node): ts.Node {
  if (ts.isVariableDeclaration(declaration)) return declaration.initializer ?? declaration;
  if (ts.isExportAssignment(declaration)) return declaration.expression;
  if (ts.isBindingElement(declaration)) return valueOf(declaration.parent.parent);
  return declaration;
}

// The library a name holds anywhere in an own value but as the callee of a call or new, as an
// operand an operator consumes, or as an argument of a call that answers no library: such as z in
// { z }, [z], () => z, a body or a member, or Script in class extends Script. z.object({}) makes
// an own value, x instanceof z.ZodType a boolean, and label.replace(UNSAFE_RUN, ' ') a string. A
// class declaration may extend a class that BASE_CLASSES lists.
function libraryInValue(code: Project, node: ts.Node, seen: Set<ts.Node>) {
  const checker = code.program.getTypeChecker();
  return (
    nodesOf(node)
      .filter(found => ts.isIdentifier(found) && valueName(found, node))
      .filter(found => callee(found) === false && consumed(found) === false)
      .filter(
        found => extended(found) === false || baseClass(code, symbolOf(checker, found)) === false,
      )
      .map(found => ({ found, library: libraryOfName(code, valueSymbolOf(checker, found), seen) }))
      // the result of a call is walked only for a name that leads to a library
      .find(({ found, library }) => library !== undefined && answeredOwn(code, found) === false)
      ?.library
  );
}

const symbolOf = (checker: ts.TypeChecker, node: ts.Node) => checker.getSymbolAtLocation(node);

// Whether a name stands for a value: not the name a node gives itself or its member, as in
// x.name, { name: 1 } or (name) => 1, not the key of a destructured member, as in
// ({ name: n }) => n, and not a name in a type. In { name } it is both.
function valueName(node: ts.Node, value: ts.Node) {
  const parent = node.parent;
  if (ts.isShorthandPropertyAssignment(parent)) return true;
  const named = 'name' in parent && parent.name === node;
  const key = ts.isBindingElement(parent) && parent.propertyName === node;
  return named === false && key === false && typed(node, value) === false;
}

// Whether a node stands in a type below the value it belongs to, such as z in x: z.core.$ZodType;
// what a class extends is a value, though the compiler parses it as a type.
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

// Whether a name and its members are the operand of an operator that yields a primitive, as in
// x instanceof z.ZodType or typeof z; only an assignment and the operators PASSING lists yield an
// operand itself.
function consumed(node: ts.Node) {
  const parent = memberTop(node).parent;
  if (ts.isBinaryExpression(parent)) {
    const kind = parent.operatorToken.kind;
    return PASSING.has(kind) === false && assignment(kind) === false;
  }
  const unary = ts.isPrefixUnaryExpression(parent) || ts.isPostfixUnaryExpression(parent);
  return unary || ts.isTypeOfExpression(parent) || ts.isVoidExpression(parent);
}

// Whether a name begins the callee of a call or new, as z in z.object({}).
function callee(node: ts.Node) {
  const top = memberTop(node);
  const parent = top.parent;
  return (ts.isCallExpression(parent) || ts.isNewExpression(parent)) && parent.expression === top;
}

// Whether a name and its members are an argument of a call or new whose result refers to no
// library, as UNSAFE_RUN in label.replace(UNSAFE_RUN, ' '): the call uses the library value, and
// what it answers is its own.
function answeredOwn(code: Project, node: ts.Node) {
  const argument = memberTop(node);
  const call = argument.parent;
  // the callee is filtered before, so a name a call holds is one of its arguments
  if (ts.isCallExpression(call) === false && ts.isNewExpression(call) === false) return false;
  const result = code.program.getTypeChecker().getTypeAtLocation(call);
  return refersToLibrary(code, result, new Set(), 0) === false;
}

// Whether a type refers to a library declaration, by its alias, its symbol or a type it is made
// of. A type the checker cannot decide counts as one, so a call that answers it stays refused;
// `seen` holds the types on the way, so a cycle ends.
function refersToLibrary(code: Project, type: ts.Type, seen: Set<ts.Type>, depth: number): boolean {
  if (seen.has(type)) return false;
  if (depth > TYPE_DEPTH || (type.flags & UNDECIDED) !== 0) return true;
  const symbols = [type.aliasSymbol, type.getSymbol()];
  if (symbols.some(symbol => libraryIn(code, symbol?.declarations ?? []) !== undefined))
    return true;
  const next = new Set(seen).add(type);
  return partsOf(code, type).some(part => refersToLibrary(code, part, next, depth + 1));
}

// The types a type is made of: its type arguments, the members of a union or an intersection, the
// constraint of a type parameter, and for an object type of the code its signatures, index types,
// bases and properties. The platform's types are opened only to their type arguments.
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

// A generic type with its type arguments, such as Promise<typeof z>.
function isReference(type: ts.Type): type is ts.TypeReference {
  const flags = 'objectFlags' in type ? type.objectFlags : 0;
  return typeof flags === 'number' && (flags & ts.ObjectFlags.Reference) !== 0;
}

// The types an object type holds: what its signatures take and answer, its index types, its bases
// and its properties.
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

// Whether a symbol is the platform's: TypeScript's lib or Node's types declare it.
function platform(code: Project, symbol: ts.Symbol | undefined) {
  const files = (symbol?.declarations ?? []).map(declaration => declaration.getSourceFile());
  return files.length > 0 && files.every(file => platformFile(code, file));
}

const platformFile = (code: Project, file: ts.SourceFile) =>
  code.program.isSourceFileDefaultLibrary(file) ||
  code.libraries.get(file.fileName) === '@types/node';

// Whether a name is what a class declaration extends, as RefusalError in
// class Refused extends RefusalError {}.
function extended(node: ts.Node) {
  const type = node.parent;
  if (ts.isExpressionWithTypeArguments(type) === false || type.expression !== node) return false;
  const clause = type.parent;
  const extending = ts.isHeritageClause(clause) && clause.token === ts.SyntaxKind.ExtendsKeyword;
  return extending && ts.isClassDeclaration(clause.parent);
}

// Whether a symbol is, past its aliases, a library class that BASE_CLASSES lists.
function baseClass(code: Project, symbol: ts.Symbol | undefined) {
  const target = symbol === undefined ? undefined : followed(code, symbol);
  if (target === undefined) return false;
  const library = libraryIn(code, target.declarations ?? []);
  return BASE_CLASSES.some(base => base.library === library && base.name === target.name);
}

// The library whose type an interface extends.
function libraryExtended(code: Project, node: ts.InterfaceDeclaration, seen: Set<ts.Node>) {
  const checker = code.program.getTypeChecker();
  return (node.heritageClauses ?? [])
    .flatMap(clause => clause.types)
    .map(type => libraryOfName(code, checker.getSymbolAtLocation(lastOf(type.expression)), seen))
    .find(found => found !== undefined);
}

// The last name of a dotted name, such as ZodType in z.ZodType.
function lastOf(node: ts.Node): ts.Node {
  if (ts.isQualifiedName(node)) return node.right;
  if (ts.isPropertyAccessExpression(node)) return node.name;
  return node;
}

// Every node below one, the node itself first.
function nodesOf(node: ts.Node | undefined, found: ts.Node[] = []) {
  if (node === undefined) return found;
  found.push(node);
  ts.forEachChild(node, child => {
    nodesOf(child, found);
  });
  return found;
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

// An empty file for each letter of jobs, each a job of its own.
function jobFiles(directory: string, jobs: string) {
  return Object.fromEntries([...jobs].map(job => [`${directory}/${job}.ts`, 'export {};\n']));
}

// A library in the tree's node_modules/, whose declarations answer every path into it.
function library(name: string, declarations: string) {
  const exports = { '.': { types: './index.d.ts' }, './*': { types: './index.d.ts' } };
  return {
    [`node_modules/${name}/package.json`]: JSON.stringify({ name, type: 'module', exports }),
    [`node_modules/${name}/index.d.ts`]: declarations,
  };
}

// The package.json and tsconfig.json of a package with the "imports" line, whose code lies in the
// directories `include` names.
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

// A package named like adx, whose code breaks every rule once.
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

// A package with a program, whose bin/ imports past cli/ and decides, and whose doors import cli/.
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

// A package with tests and fakes that reach the code, the build and each other in each way the list
// of the tests allows and in each it refuses.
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
  ...library('zod', 'export declare const z: unknown;\n'),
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

// A repository with a module file of each other kind, and such files where no check looks.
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

// A package with a directory of 15 jobs beside a README.md and a dotfile, one of 16, and a bin/
// that holds no jobs.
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

// A package whose read/ holds a part named as a job beside files that are jobs, and a file that
// only a file of another directory imports, which the list of imports refuses instead.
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

// A package whose list/paged.ts holds a binding of each form a constant can take, and each form
// that makes none.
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

// A package whose files use the function that declares an error code in each way the rule refuses,
// beside its calls in the issues.ts of a directory, a function of the same name, and a type.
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

// The declarations of the libraries the trees below import, made of the names they use.
const LIBRARIES = {
  ...library(
    'zod',
    'export declare const z: { string(): unknown };\nexport declare namespace z { type output<AnySchema> = AnySchema; interface ZodType {} interface ZodObject {} }\nexport interface ZodType {}\n',
  ),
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
};

// A package whose directories import libraries in each way the rule refuses, and in each it allows.
const BROKEN_LIBRARIES = {
  ...config(['core', 'list', 'node']),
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
};

// A package whose files pass a library on by an export in each way the rule refuses, beside the
// type aliases of zod and rxjs in their parts, a class that extends RefusalError, and the values a
// library call makes.
const BROKEN_EXPORTS = {
  ...config(['core', 'list']),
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
};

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

test('no file passes a library on by an export, but a part passes on types of its library', () => {
  assert.deepEqual(libraryExports(code, ROOT), []);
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
  // a new directory counts as a feature, and a .mts file is read while a .js file is not compiled;
  // unnamed/ is read too: include does not name it, but index.ts imports it, so the build compiles it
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
  // the root's door counts too, and an import in a doc comment is none
  assert.deepEqual(platformImports(found.imports), [
    'brand-new/a.ts imports node:fs/promises',
    'brand-new/a.ts imports path',
    'brand-new/a.ts imports node:os',
    'index.ts imports node:fs',
  ]);
  // Node's require loads a module under any name; kept in a binding or called with no literal,
  // no tool can follow it
  assert.deepEqual(
    found.imports.filter(i => i.spec === null).map(i => i.file),
    ['node/load.ts', 'node/load.ts', 'steps/step.ts'],
  );
  // a name counts in each form that reaches it: a member, a string in x['name'], a name taken out
  // of an object, and a name in a type; a name TypeScript's lib declares too, as ImportMeta, is no
  // name only Node has. A common global passes, read through globalThis too, and so does a member
  // of its types that TypeScript's web lib declares on it, as pathname of what new URL() makes or
  // now of performance, and of import.meta, as url; a member Node adds, as nodeTiming of
  // performance or dirname of import.meta, one a dotted name of the list leaves out, as
  // navigator.platform, and a member of what a common global answers, as unref of a timer, do not,
  // nor close of a timer, though the web lib names a member close of MessagePort. URLPattern, which
  // the web lib lacks, opens the members Node's types give it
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
  // @types/node from a checkout outside the tree, as pnpm link puts it, lies below no
  // node_modules/: its package.json names it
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
  // an absolute path, a file: URL and a link name the temporary root, so they are made once tree()
  // made it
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
  // the root's door counts too: it reaches list/ past its index.ts; list/linked.ts reaches core/
  // through a link, and linked reaches list/ through one in node_modules/; node/write.ts reaches its
  // own entry through dist/; #list resolves to a file that is no index.ts; #nope, nope and
  // ./missing.ts reach no file; an import in a doc comment is none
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
  // undefined, NaN and Infinity make constants, a binding that takes the name Infinity does not;
  // an enum is one when each member is, a member standing for its own value within its enum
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
  // the checker resolves each name, past an import under another name and a re-export, and a name
  // taken out of an object stands for its property; a call in a function or a class of issues.ts
  // runs whenever another file calls it; the root and bin/ are no directory with code, not even in
  // an issues.ts of their own, and list/deep/issues.ts is no issues.ts of list/; a function of the
  // same name, a type, an import and an export pass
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

test('names a library two files of a directory import, and zod or rxjs outside its part', () => {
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
  ]);
});

test('names each file that passes a library on by an export, but a part that passes on types of its library', () => {
  const root = tree(BROKEN_EXPORTS);
  // utils moves out of the tree and is linked back, as pnpm link does: its files then lie below
  // no node_modules/
  const outside = mkdtempSync(join(tmpdir(), 'adx-layout-'));
  renameSync(join(root, 'node_modules/@honeyglass/utils'), join(outside, 'utils'));
  symlinkSync(join(outside, 'utils'), join(root, 'node_modules/@honeyglass/utils'));
  const found = libraryExports(programOf(root), root);
  rmSync(root, { recursive: true });
  rmSync(outside, { recursive: true });
  // a class declaration that extends RefusalError of @honeyglass/utils passes; a class expression
  // or an interface that extends it, a class that extends another class of it or one of the same
  // name elsewhere do not. A type is read at every depth, its type arguments and members and
  // import('…') included: a part passes on a type of its library anywhere, as list/table.schema.ts
  // does, never typeof a library value, nor an own name for one. typeof a library value is read in
  // any declaration, in the type of a variable, a signature or a class member too, and a namespace
  // passes on what it exports
  // A value passes a library on in any declaration: a function's body, a class's member, a
  // namespace, what a class extends; a value beside a type alias of the same name stays a value.
  // A declaration file of the tree is read as its own. An operand of instanceof or typeof, a
  // callee, a type and an argument of a call that answers no library pass nothing on, as in
  // list/sent.ts and list/grown.ts, whose Tree holds itself; Object.freeze(z), Promise.resolve(z),
  // id(z) and wrap(Script) answer a library, and loose(z) answers any and box(z) a generic method,
  // which nothing can decide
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
  ]);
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
  // a link and an absolute path name the temporary root, so they are made once tree() made it
  symlinkSync('../../core', join(root, 'tests/utils/link'));
  symlinkSync('../../list/paged.ts', join(root, 'node_modules/linked/index.d.ts'));
  const absolute = join(root, 'core/answer.ts');
  writeFileSync(join(root, 'tests/api/paths.api.spec.ts'), `import '${absolute}';\n`);
  writeFileSync(join(root, 'tests/internals/answer.internals.spec.ts'), `import '${absolute}';\n`);
  const found = sourceOf(root);
  const imports = importsIn(root, 'tests', testFilesOf(root));
  rmSync(root, { recursive: true });
  // the package's own name reaches dist/, as Node resolves it, though the root's tsconfig.json maps
  // it to index.ts; a test helper and an e2e test reach the code only through a door;
  // tests/utils/link leads into core/, and linked into list/ through node_modules/; an internals
  // test reaches any file of the code by a relative path, but no other directory; an import() of
  // no literal shows as null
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

// What diagnosticsOf throws for hello/case.types.ts of a temporary tree, removed before any assert.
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

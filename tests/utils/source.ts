/**
 * What the layout test reads of a source tree, through the TypeScript compiler.
 *
 * Import, Source, sourceOf: the directories with code, each import with the directory it stands in,
 * the file and the directory it reaches, and what the compiler could not read.
 * Project, programOf: the compiler's program of the code, with the package of each library file.
 * importsIn: every import of other files, such as the tests, resolved as the code's are.
 * NodeName, nodeNamesOf: each name outside node/ that only Node declares and no list opens.
 * referenced: the symbol a name stands for, a name taken out of an object for its property.
 * Decision, decisionsOf: each top-level statement of a directory that does more than import or call.
 * diagnosticsOf: what the compiler says in a file of cases where its `@ts-expect-error` lines
 * stand.
 *
 * The files are the ones the tree's tsconfig.json names, whatever their extension, and each one the
 * build compiles beside them, such as a file that an included file imports from a directory
 * `include` does not name. Every specifier is resolved as the compiler resolves it, so a
 * self-reference, such as '@honeyglass/adx/node', reaches dist/ and not the code, and the file it
 * reaches is taken where it really is, past every link.
 *
 * @example const { directories, imports } = sourceOf(ROOT);
 */
import { realpathSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { dirname, join, relative, resolve, sep } from 'node:path';
import ts from 'typescript';
import { z } from 'zod';

/**
 * One import of one file. `from` is the top-level directory of the file, '' for a file at the root.
 * `target` is the file the import reaches, from the root where it really is, and null where it
 * reaches no file, such as a module of Node. `to` is the top-level directory of the target, '' for
 * a root file, and null for no file or a library's, which really lies outside the tree or below
 * node_modules/; a relative spec that reaches no file keeps the directory its path names. `spec` is
 * null for an import() of no literal.
 *
 * A module is loaded by an import, an export, import() and Node's require, whatever name it has; a
 * load whose path is no literal has no spec, since nothing can tell where it leads.
 */
export type Import = {
  file: string;
  from: string;
  spec: string | null;
  target: string | null;
  to: string | null;
};

export type Source = { directories: string[]; imports: Import[]; issues: string[] };

/**
 * The program of a tree: its tsconfig.json, the compiler's program, the path of each file of the
 * code, and the package of each file of the program that is a library's, by the name its
 * package.json gives, so a library is named alike, installed or linked from outside the tree.
 */
export type Project = {
  config: ts.ParsedCommandLine;
  program: ts.Program;
  files: string[];
  libraries: Map<string, string>;
};

/** What the reader of imports asks of a program: its checker and its library files. */
type Loads = Pick<Project, 'program' | 'libraries'>;

/** A name that only @types/node declares, used in a file outside node/. */
export type NodeName = { file: string; name: string };

/** A top-level statement, as written, that is neither an import nor a call of names. */
export type Decision = { file: string; text: string };

/**
 * @param root - the directory with a tsconfig.json, such as the repository root
 * @returns the top-level directories with a compiled file, '' for the root, every import, and the
 * diagnostics of the tsconfig.json
 */
export function sourceOf(root: string): Source {
  const code = programOf(root);
  const files = code.files.map(path => fileOf(root, path));
  const directories = [...new Set(files.map(directoryOf))].sort();
  const real = realpathSync(root);
  const imports = files.flatMap(file => importsOf(root, real, code, file));
  return { directories, imports, issues: code.config.errors.map(messageOf) };
}

/**
 * @param root - the directory with a tsconfig.json, such as the repository root
 * @param project - the directory below the root whose tsconfig.json compiles the files, such as
 * tests; the root's maps the package's own name to the code, where Node reaches dist/
 * @param files - the paths from the root of files outside the code, such as tests/api/x.api.spec.ts
 * @returns every import of those files, resolved with the options of the project's tsconfig.json
 */
export function importsIn(root: string, project: string, files: string[]): Import[] {
  const { options } = configOf(join(root, project));
  const program = ts.createProgram(
    files.map(file => join(root, file)),
    options,
  );
  const loads = { program, libraries: librariesOf(root, program) };
  const real = realpathSync(root);
  return files.flatMap(file => importsOf(root, real, loads, file));
}

/**
 * @param root - the directory with a tsconfig.json, such as the repository root
 * @returns the parsed tsconfig.json, the program it makes, the path of each file of the code, and
 * the package of each library file of the program
 */
export function programOf(root: string): Project {
  const config = configOf(root);
  const program = ts.createProgram(config.fileNames, config.options);
  const files = codeOf(root, config, program);
  return { config, program, files, libraries: librariesOf(root, program) };
}

/**
 * @param root - the directory with a tsconfig.json, such as the repository root
 * @param adapter - the directory that may use Node, such as node
 * @param common - the globals every directory may use, though only Node declares them there, such
 * as URL; a dotted name opens one member of a global, such as navigator.userAgent
 * @returns each file outside the adapter and each name in it whose every declaration is Node's,
 * but a global the list names and a member TypeScript's web lib declares on it
 */
export function nodeNamesOf(root: string, adapter: string, common: readonly string[]): NodeName[] {
  const { program, files, libraries } = programOf(root);
  const checker = program.getTypeChecker();
  const open = openOf(checker, common);
  return files
    .filter(path => directoryOf(fileOf(root, path)) !== adapter)
    .flatMap(path => namesOf(program.getSourceFile(path), checker))
    .filter(found => onlyNode(found.symbol, libraries))
    .filter(found => opened(checker, open, found.symbol) === false)
    .map(found => ({ file: fileOf(root, found.path), name: found.name }))
    .filter((found, i, all) => all.findIndex(other => same(other, found)) === i);
}

/**
 * @param root - the directory with a tsconfig.json, such as the repository root
 * @param directory - the top-level directory whose files may only import and call, such as bin
 * @returns each top-level statement there that is no import and no call of names
 */
export function decisionsOf(root: string, directory: string): Decision[] {
  const { program, files } = programOf(root);
  return files
    .filter(path => directoryOf(fileOf(root, path)) === directory)
    .flatMap(path => program.getSourceFile(path) ?? [])
    .flatMap(source =>
      source.statements
        .filter(statement => plain(statement) === false)
        .map(statement => ({
          file: fileOf(root, source.fileName),
          text: statement.getText(source),
        })),
    );
}

/**
 * A case that must not compile stands once, behind `@ts-expect-error` in a `.types.ts` file, and a
 * test reads what the compiler says there: the file is compiled without those lines.
 *
 * @param file - the path of the file from the working directory, such as
 * proto/examples/refuse.types.ts
 * @returns the message of each diagnostic of the file, compiled with the options of the
 * tsconfig.json of its package and with its `@ts-expect-error` lines left out
 * @throws an Error when the package of the file has no tsconfig.json, or when it has errors: other
 * options would change what the compiler says
 */
export function diagnosticsOf(file: string): string[] {
  const path = resolve(file);
  const found = configPathOf(file, dirname(path));
  const { options, errors } = configOf(dirname(found));
  if (errors.length > 0) {
    const said = errors.map(messageOf).join('; ');
    throw new Error(`the tsconfig.json of the package of ${file} has errors: ${said}`);
  }
  const host = ts.createCompilerHost(options);
  const readFile = host.readFile.bind(host);
  host.readFile = name =>
    resolve(name) === path ? readFile(name)?.replace(EXPECT_ERROR_LINE, '') : readFile(name);
  const program = ts.createProgram([path], options, host);
  return ts.getPreEmitDiagnostics(program, program.getSourceFile(path)).map(messageOf);
}

/**
 * The tsconfig.json of the package of the file: looked for from the file's directory up to the
 * nearest directory with a package.json and no further, so no file of the machine outside the
 * package counts.
 *
 * @param file - the file, as diagnosticsOf got it
 * @param directory - the directory to look in, the file's own first
 * @returns the path of the tsconfig.json
 * @throws an Error that names where it looked, when the package holds none
 */
function configPathOf(file: string, directory: string): string {
  const config = join(directory, 'tsconfig.json');
  if (ts.sys.fileExists(config)) return config;
  const parent = dirname(directory);
  if (ts.sys.fileExists(join(directory, 'package.json')) || parent === directory) {
    const from = dirname(resolve(file));
    throw new Error(
      `no tsconfig.json stands in the package of ${file}, from ${from} up to ${directory}`,
    );
  }
  return configPathOf(file, parent);
}

// A line that holds only a `@ts-expect-error` directive, which diagnosticsOf leaves out; the line
// stays empty, so each diagnostic keeps the line of the case.
const EXPECT_ERROR_LINE = /^[ \t]*\/\/ @ts-expect-error.*$/gm;

function configOf(root: string) {
  const path = join(root, 'tsconfig.json');
  const read = ts.readConfigFile(path, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(read.config ?? {}, ts.sys, root, undefined, path);
  return read.error === undefined ? parsed : { ...parsed, errors: [read.error, ...parsed.errors] };
}

/**
 * The files of the code: the ones tsconfig.json names, and each one the build compiles beside them.
 *
 * A directory `include` misses is still read when an included file imports it. Library files and
 * declaration files, such as those of node_modules/ and dist/, are not compiled. A file outside the
 * root is left out, as the build refuses it.
 */
function codeOf(root: string, config: ts.ParsedCommandLine, program: ts.Program) {
  const named = new Set(config.fileNames);
  return program
    .getSourceFiles()
    .filter(file => named.has(file.fileName) || compiled(program, file))
    .map(file => file.fileName)
    .filter(path => fileOf(root, path).startsWith('../') === false)
    .sort();
}

const compiled = (program: ts.Program, file: ts.SourceFile) =>
  file.isDeclarationFile === false && program.isSourceFileFromExternalLibrary(file) === false;

const messageOf = (diagnostic: ts.Diagnostic) =>
  ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n');

// A path from the root with /, as the answers show it.
const fileOf = (root: string, path: string) => relative(root, path).split(sep).join('/');

const directoryOf = (file: string) => (file.includes('/') ? (file.split('/')[0] ?? '') : '');

const same = (a: NodeName, b: NodeName) => a.file === b.file && a.name === b.name;

// `real` is the root where it really is, past every link, from which a target is named. A file the
// program does not hold gives one load no tool can follow, so no file passes unread.
function importsOf(root: string, real: string, loads: Loads, file: string): Import[] {
  const path = join(root, file);
  // the checker binds every file, which gives each node the parent read below
  loads.program.getTypeChecker();
  const source = loads.program.getSourceFile(path);
  const specs: (string | null)[] = [];
  if (source === undefined) specs.push(null);
  else collect(source, specs, loads);
  const options = loads.program.getCompilerOptions();
  return specs.map(spec => ({
    file,
    from: directoryOf(file),
    spec,
    ...(spec === null ? { target: null, to: null } : reachOf(real, path, spec, options)),
  }));
}

// The file a spec reaches where it really is, since a link can lead a relative path into another
// directory, and its top-level directory; the directory a relative path names when it reaches none.
function reachOf(real: string, path: string, spec: string, options: ts.CompilerOptions) {
  const resolved = isBuiltin(spec)
    ? undefined
    : ts.resolveModuleName(spec, path, options, ts.sys).resolvedModule;
  if (resolved === undefined) {
    const named = spec.startsWith('.')
      ? fileOf(real, resolve(realpathSync(dirname(path)), spec))
      : null;
    return { target: null, to: named === null ? null : directoryOf(named) };
  }
  const target = fileOf(real, realpathSync(resolved.resolvedFileName));
  return { target, to: isLibrary(target) ? null : directoryOf(target) };
}

// A library's file is decided by where it really lies, not by the path the compiler took, so a
// link in node_modules/ that leads into the tree reaches the tree's own directory.
const isLibrary = (target: string) =>
  target.startsWith('../') || target.split('/').includes('node_modules');

// The package of each file of the program that is a library's; TypeScript's own lib declares the
// language and is none.
function librariesOf(root: string, program: ts.Program) {
  const real = realpathSync(root);
  const paths = program
    .getSourceFiles()
    .filter(file => program.isSourceFileDefaultLibrary(file) === false)
    .map(file => file.fileName)
    .filter(path => isLibrary(fileOf(real, realpathSync(path))));
  return new Map(paths.map(path => [path, packageOf(dirname(path)) ?? path]));
}

// The name of the package a directory belongs to: the "name" of the nearest package.json at or
// above it that has one, such as zod for node_modules/zod/v4/core/.
function packageOf(directory: string): string | undefined {
  const name = nameIn(join(directory, 'package.json'));
  if (name !== undefined) return name;
  const parent = dirname(directory);
  return parent === directory ? undefined : packageOf(parent);
}

/** The part of a package.json that names its package; any other shape names none. */
const Manifest = z.object({ name: z.string() });

function nameIn(path: string) {
  const text = ts.sys.readFile(path);
  if (text === undefined) return undefined;
  const parsed = Manifest.safeParse(ts.parseConfigFileTextToJson(path, text).config);
  return parsed.success ? parsed.data.name : undefined;
}

/**
 * Walks the syntax tree for every path a file loads code from.
 *
 * Covers import and export declarations, import() calls, import('…').Type references, and every
 * call of Node's require, which the checker tells by its type, whatever the function is named.
 *
 * @param node - the node to search, the whole file at first
 * @param specs - collects each path as written, and null for a load no tool can follow
 * @param loads - the program, whose checker gives the type of a call
 */
function collect(node: ts.Node, specs: (string | null)[], loads: Loads) {
  const spec = specOf(node, loads);
  if (spec !== undefined) specs.push(spec);
  ts.forEachChild(node, child => collect(child, specs, loads));
}

// A path as written, null for a load no tool can follow, undefined for any other node.
function specOf(node: ts.Node, loads: Loads) {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
    const spec = node.moduleSpecifier;
    return spec !== undefined && ts.isStringLiteral(spec) ? spec.text : undefined;
  }
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
    const literal = node.argument.literal;
    return ts.isStringLiteral(literal) ? literal.text : undefined;
  }
  if (ts.isCallExpression(node) && loading(loads, node.expression)) {
    const [first] = node.arguments;
    return first !== undefined && ts.isStringLiteralLike(first) ? first.text : null;
  }
  return heldRequire(loads, node) ? null : undefined;
}

// Whether calling an expression loads a module: import(), or Node's require in any form.
function loading(loads: Loads, callee: ts.Expression) {
  return callee.kind === ts.SyntaxKind.ImportKeyword || isRequire(loads, callee);
}

// Node's require anywhere but called: kept, passed on or read as an object, as in
// const load = createRequire(import.meta.url), where no tool can follow what it loads.
function heldRequire(loads: Loads, node: ts.Node) {
  const value =
    ts.isIdentifier(node) ||
    ts.isPropertyAccessExpression(node) ||
    ts.isElementAccessExpression(node) ||
    ts.isCallExpression(node);
  if (value === false) return false;
  const called = ts.isCallExpression(node.parent) && node.parent.expression === node;
  const skipped = called || ts.isPartOfTypeNode(node) || ownName(node);
  return skipped === false && isRequire(loads, node);
}

// The name a node gives itself or a member, as in const load = … or x.require.
const ownName = (node: ts.Node) => 'name' in node.parent && node.parent.name === node;

// Whether an expression is Node's require: its type has a call signature that requireSignature
// names, whatever the expression is called.
function isRequire(loads: Loads, node: ts.Node) {
  const type = loads.program.getTypeChecker().getTypeAtLocation(node);
  return type.getCallSignatures().some(signature => requireSignature(loads, signature.declaration));
}

/**
 * A definition, from Node's docs on CommonJS modules: the two calls that load a module, as
 * @types/node declares them. One is the call of the interface NodeJS.Require, which the global
 * require and createRequire() answer; the other is the method require of NodeJS.Module.
 */
function requireSignature(loads: Loads, declaration: ts.Node | undefined) {
  if (declaration === undefined) return false;
  const owner = declaration.parent;
  const ownedBy = (name: string) => ts.isInterfaceDeclaration(owner) && owner.name.text === name;
  const call = ts.isCallSignatureDeclaration(declaration) && ownedBy('Require');
  const named = ts.isMethodSignature(declaration) && ts.isIdentifier(declaration.name);
  const method = named && declaration.name.text === 'require' && ownedBy('Module');
  const file = declaration.getSourceFile().fileName;
  return (call || method) && loads.libraries.get(file) === '@types/node';
}

type Named = { path: string; name: string; symbol: ts.Symbol | undefined };

// Every name of a file with the symbol the checker binds it to: each identifier, and the string of
// x['name'], so globalThis['process'] names process too.
function namesOf(source: ts.SourceFile | undefined, checker: ts.TypeChecker): Named[] {
  if (source === undefined) return [];
  const found: Named[] = [];
  visit(source, node => {
    const name = nameOf(node);
    if (name === undefined) return;
    found.push({ path: source.fileName, name, symbol: referenced(checker, node, name) });
  });
  return found;
}

// The name a node gives: an identifier, or the string of x['name']; undefined for any other node.
function nameOf(node: ts.Node) {
  if (ts.isIdentifier(node)) return node.text;
  const member = ts.isStringLiteral(node) && ts.isElementAccessExpression(node.parent);
  return member ? node.text : undefined;
}

/**
 * The symbol a name stands for; a name taken out of an object, as in const { env } = process,
 * stands for the object's property, not for the new binding.
 *
 * @param checker - the type checker of the program that holds the name
 * @param node - the name, an identifier or the string of x['name']
 * @param name - its text
 * @returns the symbol, undefined where the checker resolves none
 */
export function referenced(checker: ts.TypeChecker, node: ts.Node, name: string) {
  const element = node.parent;
  const taken = ts.isBindingElement(element) && element.name === node;
  if (taken && element.propertyName === undefined && ts.isObjectBindingPattern(element.parent)) {
    return checker.getTypeAtLocation(element.parent).getProperty(name);
  }
  return checker.getSymbolAtLocation(node);
}

// An import, or one call that decides nothing, alone or after await or void.
function plain(statement: ts.Statement) {
  if (ts.isImportDeclaration(statement)) return true;
  if (ts.isExpressionStatement(statement) === false) return false;
  const { expression } = statement;
  const unwrapped =
    ts.isAwaitExpression(expression) || ts.isVoidExpression(expression)
      ? expression.expression
      : expression;
  return ts.isCallExpression(unwrapped) && plainCall(unwrapped);
}

// A call of a name chain, never of a member of a call's result, whose arguments are literals and
// name chains; ?. on the call is a decision.
function plainCall(call: ts.CallExpression) {
  if (call.questionDotToken !== undefined || nameChain(call.expression) === false) return false;
  return call.arguments.every(argument => LITERALS.has(argument.kind) || nameChain(argument));
}

// A name, or a member of a name chain, such as main or tool.main, with no ?. on the way.
function nameChain(expression: ts.Expression): boolean {
  if (ts.isIdentifier(expression)) return true;
  if (ts.isPropertyAccessExpression(expression) === false) return false;
  return expression.questionDotToken === undefined && nameChain(expression.expression);
}

/** An allow-list: the literals an argument may be, a template only without expressions. */
const LITERALS = new Set([
  ts.SyntaxKind.StringLiteral,
  ts.SyntaxKind.NumericLiteral,
  ts.SyntaxKind.TrueKeyword,
  ts.SyntaxKind.FalseKeyword,
  ts.SyntaxKind.NoSubstitutionTemplateLiteral,
]);

function visit(node: ts.Node, each: (node: ts.Node) => void) {
  each(node);
  ts.forEachChild(node, child => visit(child, each));
}

// A name exists only on Node when @types/node declares it, and neither TypeScript's lib nor the
// tree; the package of a file is read from its package.json, wherever the file lies.
function onlyNode(symbol: ts.Symbol | undefined, libraries: Map<string, string>) {
  const files = (symbol?.declarations ?? []).map(d => d.getSourceFile().fileName);
  if (files.length === 0) return false;
  return files.every(file => libraries.get(file) === '@types/node');
}

/**
 * What a list of globals opens: each global it names, and on the types of each, and of
 * import.meta, the `members` TypeScript's web lib declares there, or the one a dotted name gives.
 */
type Open = { globals: Set<ts.Symbol>; types: { type: ts.Type; members: Set<string> }[] };

/** What a global name may stand for: a value, a type or a namespace. */
const MEANING = ts.SymbolFlags.Value | ts.SymbolFlags.Type | ts.SymbolFlags.Namespace;

/**
 * A definition: TypeScript's own web lib for a runtime without a window, with the language it builds
 * on, whose members of each global are the web platform's. lib.dom.d.ts declares no WinterTC global
 * that lib.webworker.d.ts lacks; both lack URLPattern.
 */
const WEB_LIB = [
  'lib.es2024.d.ts',
  'lib.webworker.d.ts',
  'lib.webworker.iterable.d.ts',
  'lib.webworker.asynciterable.d.ts',
];

/** The type of import.meta, which every module has; the web lib declares its url and resolve. */
const IMPORT_META = 'ImportMeta';

// Each name of the list as the checker resolves it among the globals, with the members it opens;
// a name the program does not declare, such as WebAssembly without the DOM lib, opens nothing.
// The type of import.meta opens the members the web lib gives it too, though it is no global.
function openOf(checker: ts.TypeChecker, common: readonly string[]): Open {
  const web = webChecker();
  const entries = common.flatMap(entry => {
    const [name = '', member] = entry.split('.');
    return openingOf(checker, web, name, member) ?? [];
  });
  const meta = openingOf(checker, web, IMPORT_META, undefined);
  const opening = meta === undefined ? entries : [...entries, meta];
  return {
    globals: new Set(entries.map(({ symbol }) => symbol)),
    types: opening.flatMap(({ symbol, members }) =>
      typesOf(checker, symbol).map(type => ({ type, members })),
    ),
  };
}

// A global of the program and the members it opens, all or the one `member` names: those the web
// lib declares on it, or, for a global of the list the web lib lacks, such as URLPattern, those its
// own types have, as no web reference exists to narrow them.
function openingOf(
  checker: ts.TypeChecker,
  web: ts.TypeChecker,
  name: string,
  member: string | undefined,
) {
  const symbol = checker.resolveName(name, undefined, MEANING, false);
  if (symbol === undefined) return undefined;
  const declared = web.resolveName(name, undefined, MEANING, false);
  const names =
    declared === undefined ? memberNamesOf(checker, symbol) : memberNamesOf(web, declared);
  const members = new Set(names.filter(each => member === undefined || each === member));
  return { symbol, members };
}

// The checker of TypeScript's web lib alone; its files declare no default lib beside them.
function webChecker() {
  const directory = dirname(ts.getDefaultLibFilePath({}));
  const files = WEB_LIB.map(name => join(directory, name));
  return ts.createProgram(files, { noEmit: true, types: [] }).getTypeChecker();
}

// The names of the members a checker's types of a global have.
function memberNamesOf(checker: ts.TypeChecker, symbol: ts.Symbol) {
  return typesOf(checker, symbol).flatMap(type => type.getProperties().map(each => each.name));
}

// The types whose members a global opens: the type it declares, the type of its value, and what
// its constructor makes, as new URL() makes the URL of node:url.
function typesOf(checker: ts.TypeChecker, symbol: ts.Symbol): ts.Type[] {
  const named = (symbol.flags & (ts.SymbolFlags.Class | ts.SymbolFlags.Interface)) !== 0;
  const declared = named ? [checker.getDeclaredTypeOfSymbol(symbol)] : [];
  const value =
    (symbol.flags & ts.SymbolFlags.Value) !== 0 ? [checker.getTypeOfSymbol(symbol)] : [];
  const made = value.flatMap(type => type.getConstructSignatures().map(s => s.getReturnType()));
  return [...declared, ...value, ...made];
}

// Whether the list opens a name: a global only when the list names it, even when it is read as a
// member, as in globalThis.process; any other name when a type the list opens has it as a member,
// declared there, and the web lib declares it on that global too, such as pathname of URL, but
// never one Node adds, such as eventLoopUtilization of performance.
function opened(checker: ts.TypeChecker, open: Open, symbol: ts.Symbol | undefined) {
  if (symbol === undefined) return false;
  const global = checker.resolveName(symbol.name, undefined, MEANING, false) === symbol;
  if (global) return open.globals.has(symbol);
  return open.types.some(
    ({ type, members }) =>
      members.has(symbol.name) && declares(type.getProperty(symbol.name), symbol),
  );
}

// Whether a member of a type is the symbol, by its declarations, as a member of a generic type is
// another symbol for each of its type arguments.
function declares(member: ts.Symbol | undefined, symbol: ts.Symbol) {
  const declarations = member?.declarations ?? [];
  return (symbol.declarations ?? []).every(declaration => declarations.includes(declaration));
}

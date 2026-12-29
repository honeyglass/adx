import { realpathSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { dirname, join, relative, resolve, sep } from 'node:path';
import ts from 'typescript';
import { z } from 'zod';

export type Import = {
  file: string;
  from: string;
  spec: string | null;
  target: string | null;
  to: string | null;
};

export type Source = { directories: string[]; imports: Import[]; issues: string[] };

export type Project = {
  config: ts.ParsedCommandLine;
  program: ts.Program;
  files: string[];
  libraries: Map<string, string>;
};

type Loads = Pick<Project, 'program' | 'libraries'>;

export type NodeName = { file: string; name: string };

export type Decision = { file: string; text: string };

export type Diagnostic = { line: number; message: string };

export function sourceOf(root: string): Source {
  const code = programOf(root);
  const files = code.files.map(path => fileOf(root, path));
  const directories = [...new Set(files.map(directoryOf))].sort();
  const real = realpathSync(root);
  const imports = files.flatMap(file => importsOf(root, real, code, file));
  return { directories, imports, issues: code.config.errors.map(messageOf) };
}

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

export function programOf(root: string): Project {
  const config = configOf(root);
  const program = ts.createProgram(config.fileNames, config.options);
  const files = codeOf(root, config, program);
  return { config, program, files, libraries: librariesOf(root, program) };
}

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

export function diagnosticsOf(file: string): Diagnostic[] {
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
  return ts.getPreEmitDiagnostics(program, program.getSourceFile(path)).map(diagnostic => ({
    line: lineOf(diagnostic),
    message: messageOf(diagnostic),
  }));
}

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

const EXPECT_ERROR_LINE = /^[ \t]*\/\/ @ts-expect-error.*$/gm;

function configOf(root: string) {
  const path = join(root, 'tsconfig.json');
  const read = ts.readConfigFile(path, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(read.config ?? {}, ts.sys, root, undefined, path);
  return read.error === undefined ? parsed : { ...parsed, errors: [read.error, ...parsed.errors] };
}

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

const lineOf = ({ file, start = 0 }: ts.Diagnostic) =>
  file === undefined ? 0 : file.getLineAndCharacterOfPosition(start).line + 1;

const fileOf = (root: string, path: string) => relative(root, path).split(sep).join('/');

const directoryOf = (file: string) => (file.includes('/') ? (file.split('/')[0] ?? '') : '');

const same = (a: NodeName, b: NodeName) => a.file === b.file && a.name === b.name;

function importsOf(root: string, real: string, loads: Loads, file: string): Import[] {
  const path = join(root, file);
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

const isLibrary = (target: string) =>
  target.startsWith('../') || target.split('/').includes('node_modules');

function librariesOf(root: string, program: ts.Program) {
  const real = realpathSync(root);
  const paths = program
    .getSourceFiles()
    .filter(file => program.isSourceFileDefaultLibrary(file) === false)
    .map(file => file.fileName)
    .filter(path => isLibrary(fileOf(real, realpathSync(path))));
  return new Map(paths.map(path => [path, packageOf(dirname(path)) ?? path]));
}

function packageOf(directory: string): string | undefined {
  const name = nameIn(join(directory, 'package.json'));
  if (name !== undefined) return name;
  const parent = dirname(directory);
  return parent === directory ? undefined : packageOf(parent);
}

const Manifest = z.object({ name: z.string() });

function nameIn(path: string) {
  const text = ts.sys.readFile(path);
  if (text === undefined) return undefined;
  const parsed = Manifest.safeParse(ts.parseConfigFileTextToJson(path, text).config);
  return parsed.success ? parsed.data.name : undefined;
}

function collect(node: ts.Node, specs: (string | null)[], loads: Loads) {
  const spec = specOf(node, loads);
  if (spec !== undefined) specs.push(spec);
  ts.forEachChild(node, child => collect(child, specs, loads));
}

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

function loading(loads: Loads, callee: ts.Expression) {
  return callee.kind === ts.SyntaxKind.ImportKeyword || isRequire(loads, callee);
}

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

const ownName = (node: ts.Node) => 'name' in node.parent && node.parent.name === node;

function isRequire(loads: Loads, node: ts.Node) {
  const type = loads.program.getTypeChecker().getTypeAtLocation(node);
  return type.getCallSignatures().some(signature => requireSignature(loads, signature.declaration));
}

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

function nameOf(node: ts.Node) {
  if (ts.isIdentifier(node)) return node.text;
  const member = ts.isStringLiteral(node) && ts.isElementAccessExpression(node.parent);
  return member ? node.text : undefined;
}

export function referenced(checker: ts.TypeChecker, node: ts.Node, name: string) {
  const element = node.parent;
  const taken = ts.isBindingElement(element) && element.name === node;
  if (taken && element.propertyName === undefined && ts.isObjectBindingPattern(element.parent)) {
    return checker.getTypeAtLocation(element.parent).getProperty(name);
  }
  return checker.getSymbolAtLocation(node);
}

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

function plainCall(call: ts.CallExpression) {
  if (call.questionDotToken !== undefined || nameChain(call.expression) === false) return false;
  return call.arguments.every(argument => LITERALS.has(argument.kind) || nameChain(argument));
}

function nameChain(expression: ts.Expression): boolean {
  if (ts.isIdentifier(expression)) return true;
  if (ts.isPropertyAccessExpression(expression) === false) return false;
  return expression.questionDotToken === undefined && nameChain(expression.expression);
}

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

function onlyNode(symbol: ts.Symbol | undefined, libraries: Map<string, string>) {
  const files = (symbol?.declarations ?? []).map(d => d.getSourceFile().fileName);
  if (files.length === 0) return false;
  return files.every(file => libraries.get(file) === '@types/node');
}

type Open = { globals: Set<ts.Symbol>; types: { type: ts.Type; members: Set<string> }[] };

const MEANING = ts.SymbolFlags.Value | ts.SymbolFlags.Type | ts.SymbolFlags.Namespace;

const WEB_LIB = [
  'lib.es2024.d.ts',
  'lib.webworker.d.ts',
  'lib.webworker.iterable.d.ts',
  'lib.webworker.asynciterable.d.ts',
];

const IMPORT_META = 'ImportMeta';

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

function webChecker() {
  const directory = dirname(ts.getDefaultLibFilePath({}));
  const files = WEB_LIB.map(name => join(directory, name));
  return ts.createProgram(files, { noEmit: true, types: [] }).getTypeChecker();
}

function memberNamesOf(checker: ts.TypeChecker, symbol: ts.Symbol) {
  return typesOf(checker, symbol).flatMap(type => type.getProperties().map(each => each.name));
}

function typesOf(checker: ts.TypeChecker, symbol: ts.Symbol): ts.Type[] {
  const named = (symbol.flags & (ts.SymbolFlags.Class | ts.SymbolFlags.Interface)) !== 0;
  const declared = named ? [checker.getDeclaredTypeOfSymbol(symbol)] : [];
  const value =
    (symbol.flags & ts.SymbolFlags.Value) !== 0 ? [checker.getTypeOfSymbol(symbol)] : [];
  const made = value.flatMap(type => type.getConstructSignatures().map(s => s.getReturnType()));
  return [...declared, ...value, ...made];
}

function opened(checker: ts.TypeChecker, open: Open, symbol: ts.Symbol | undefined) {
  if (symbol === undefined) return false;
  const global = checker.resolveName(symbol.name, undefined, MEANING, false) === symbol;
  if (global) return open.globals.has(symbol);
  return open.types.some(
    ({ type, members }) =>
      members.has(symbol.name) && declares(type.getProperty(symbol.name), symbol),
  );
}

function declares(member: ts.Symbol | undefined, symbol: ts.Symbol) {
  const declarations = member?.declarations ?? [];
  return (symbol.declarations ?? []).every(declaration => declarations.includes(declaration));
}

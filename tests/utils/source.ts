/**
 * What the layout test reads of a source tree, through the TypeScript compiler.
 *
 * Import, Source, sourceOf: the directories with code, each import with the directory it stands in,
 * the file and the directory it reaches, and what the compiler could not read.
 * NodeName, nodeNamesOf: each name outside node/ that only Node declares, such as process.
 * Decision, decisionsOf: each top-level statement of a directory that does more than import or call.
 *
 * The files are the ones the tree's tsconfig.json names, whatever their extension, and each one the
 * build compiles beside them, such as a file that an included file imports from a directory
 * `include` does not name. Every specifier is resolved as the compiler resolves it, so a
 * self-reference, such as '@honeyglass/adx/node', reaches dist/ and not the code, and the file it
 * reaches is taken where it really is, past every link. An import() whose path is no literal has
 * no spec, since nothing can tell where it leads.
 *
 * @example const { directories, imports } = sourceOf(ROOT);
 */
import { realpathSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { dirname, join, relative, resolve, sep } from 'node:path';
import ts from 'typescript';

/**
 * One import of one file. `from` is the top-level directory of the file, '' for a file at the root.
 * `target` is the file the import reaches, from the root where it really is, and null where it
 * reaches no file, such as a module of Node. `to` is the top-level directory of the target, '' for
 * a root file, '..' outside the tree, and null for a library or no file; a relative spec that
 * reaches no file keeps the directory its path names. `spec` is null for an import() of no literal.
 */
export type Import = {
  file: string;
  from: string;
  spec: string | null;
  target: string | null;
  to: string | null;
};

export type Source = { directories: string[]; imports: Import[]; issues: string[] };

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
  const config = configOf(root);
  const program = ts.createProgram(config.fileNames, config.options);
  const files = codeOf(root, config, program).map(path => fileOf(root, path));
  const directories = [...new Set(files.map(directoryOf))].sort();
  const real = realpathSync(root);
  const imports = files.flatMap(file => importsOf(root, real, file, config.options));
  return { directories, imports, issues: config.errors.map(messageOf) };
}

/**
 * @param root - the directory with a tsconfig.json, such as the repository root
 * @param adapter - the directory that may use Node, such as node
 * @returns each file outside the adapter and each name in it whose every declaration is Node's
 */
export function nodeNamesOf(root: string, adapter: string): NodeName[] {
  const config = configOf(root);
  const program = ts.createProgram(config.fileNames, config.options);
  const checker = program.getTypeChecker();
  return codeOf(root, config, program)
    .filter(path => directoryOf(fileOf(root, path)) !== adapter)
    .flatMap(path => namesOf(program.getSourceFile(path), checker))
    .filter(found => onlyNode(found.symbol))
    .map(found => ({ file: fileOf(root, found.path), name: found.name }))
    .filter((found, i, all) => all.findIndex(other => same(other, found)) === i);
}

/**
 * @param root - the directory with a tsconfig.json, such as the repository root
 * @param directory - the top-level directory whose files may only import and call, such as bin
 * @returns each top-level statement there that is no import and no call of names
 */
export function decisionsOf(root: string, directory: string): Decision[] {
  const config = configOf(root);
  const program = ts.createProgram(config.fileNames, config.options);
  return codeOf(root, config, program)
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

// `real` is the root where it really is, past every link, from which a target is named.
function importsOf(
  root: string,
  real: string,
  file: string,
  options: ts.CompilerOptions,
): Import[] {
  const path = join(root, file);
  const text = ts.sys.readFile(path) ?? '';
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest);
  const specs: (string | null)[] = [];
  collect(source, specs);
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
  return { target, to: resolved.isExternalLibraryImport === true ? null : directoryOf(target) };
}

/**
 * Walks the syntax tree for every path a file loads code from.
 *
 * Covers import and export declarations, import() calls and import('…').Type references.
 *
 * @param node - the node to search, the whole file at first
 * @param specs - collects each path as written, and null for an import() no tool can follow
 */
function collect(node: ts.Node, specs: (string | null)[]) {
  const spec = specOf(node);
  if (spec !== undefined) specs.push(spec);
  ts.forEachChild(node, child => collect(child, specs));
}

// A path as written, null for an import() no tool can follow, undefined for any other node.
function specOf(node: ts.Node) {
  if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
    const spec = node.moduleSpecifier;
    return spec !== undefined && ts.isStringLiteral(spec) ? spec.text : undefined;
  }
  if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
    const literal = node.argument.literal;
    return ts.isStringLiteral(literal) ? literal.text : undefined;
  }
  if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
    const [first] = node.arguments;
    return first !== undefined && ts.isStringLiteralLike(first) ? first.text : null;
  }
  return undefined;
}

type Named = { path: string; name: string; symbol: ts.Symbol | undefined };

// Every identifier of a file with the symbol the checker binds it to.
function namesOf(source: ts.SourceFile | undefined, checker: ts.TypeChecker): Named[] {
  if (source === undefined) return [];
  const found: Named[] = [];
  visit(source, node => {
    if (ts.isIdentifier(node) === false) return;
    found.push({
      path: source.fileName,
      name: node.text,
      symbol: checker.getSymbolAtLocation(node),
    });
  });
  return found;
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

// A name exists only on Node when @types/node declares it, and neither TypeScript's lib nor the tree.
function onlyNode(symbol: ts.Symbol | undefined) {
  const files = (symbol?.declarations ?? []).map(d => d.getSourceFile().fileName);
  if (files.length === 0) return false;
  return files.every(file => file.includes('/node_modules/@types/node/'));
}

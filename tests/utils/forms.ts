import { ESLint, Linter, type AST, type Scope, type SourceCode } from 'eslint';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import tseslint from 'typescript-eslint';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const TREE = fileURLToPath(new URL('../fixtures/lint/', import.meta.url));

// A newline here would end the statement or change what the parser reads, so the comment stays
// on the line.
const NO_BREAK_AFTER = new Set([
  'return',
  'throw',
  'break',
  'continue',
  'yield',
  'async',
  'declare',
  'type',
  'abstract',
  'readonly',
  'private',
  'protected',
  'public',
  'interface',
  'namespace',
  'module',
  'asserts',
  'in',
  'out',
]);
const NO_BREAK_BEFORE = new Set(['=>', 'as', 'satisfies', '!', '?', '++', '--', '<', '[', 'is']);

const eslint = new ESLint({ cwd: TREE, overrideConfigFile: `${ROOT}eslint.config.ts` });

/**
 * The messages of `rule` under the repository's config on a case at `file` of the fixture tree, in
 * each of its forms, each with the text it stands at and the sentence it says. A case that does not
 * parse answers the parser's message.
 */
export async function messageIdsOf(rule: string, code: string, file: string) {
  const filePath = `${TREE}${file}`;
  const linted = [];
  for (const [form, text] of Object.entries(formsOf(code))) {
    const [result] = await eslint.lintText(text, { filePath });
    const messages = (result?.messages ?? []).filter(
      message => message.ruleId === rule || message.fatal === true,
    );
    const messageIds = messages.map(message => message.messageId ?? message.message);
    const at = messages.map(one => textAt(text, one));
    linted.push({ form, code: text, messageIds, at, says: messages.map(one => one.message) });
  }
  // The project service keeps the last text it linted at a path for every later case, so a case
  // ends by linting the file's own text.
  await eslint.lintText(await readFile(filePath, 'utf8'), { filePath });
  return linted;
}

function textAt(code: string, { line, column, endLine, endColumn }: Linter.LintMessage) {
  const lines = code.split('\n').slice(line - 1, endLine);
  const last = lines.length - 1;
  return lines
    .map((text, i) =>
      text.slice(i === 0 ? column - 1 : 0, i === last ? (endColumn ?? 1) - 1 : undefined),
    )
    .join('\n');
}

/**
 * A case as written, spread over lines with a comment between every two tokens, and with every
 * local name renamed, so a rule holds on the shape and not on one spelling.
 */
function formsOf(code: string) {
  return { written: code, spread: spread(code), renamed: renamed(code) };
}

function spread(code: string) {
  const source = parsed(code);
  const { tokens } = source.ast;
  return tokens
    .map((token, i) => {
      const before = tokens[i - 1];
      // The value of a private name lacks its '#', which only the text holds.
      const text = source.getText(token);
      if (before === undefined) return text;
      const inline =
        NO_BREAK_AFTER.has(before.value) ||
        NO_BREAK_BEFORE.has(token.value) ||
        isConditional(source, token);
      return `${inline ? ' /* between */ ' : '\n/* between */\n'}${text}`;
    })
    .join('');
}

// TypeScript reads a newline before the `extends` of a conditional type as the end of the type.
function isConditional(source: SourceCode, token: AST.Token) {
  // ESLint's types know no node of TypeScript; the parser of typescript-eslint gives them.
  const type: string | undefined = source.getNodeByRangeIndex(token.range[0])?.type;
  return token.value === 'extends' && type === 'TSConditionalType';
}

/**
 * The code with every name it declares renamed. A name another file reads keeps its spelling
 * there: an import as `{ Planned as PlannedRenamed }`, an export as
 * `export { judgedRenamed as judged }`, and a shorthand property its key, so the renamed code
 * means what the original means.
 */
function renamed(code: string) {
  const source = parsed(code);
  const edits = new Map<number, { end: number; text: string }>();
  for (const variable of source.scopeManager.scopes.flatMap(scope => scope.variables)) {
    if (variable.defs.length === 0 || isAugmenting(variable)) continue;
    const identifiers = [
      ...variable.identifiers,
      ...variable.references.map(reference => reference.identifier),
    ];
    for (const identifier of identifiers) {
      if (identifier.type !== 'Identifier') continue;
      const [start] = source.getRange(identifier);
      edits.set(start, {
        end: start + identifier.name.length,
        text: renamingOf(source, identifier, `${variable.name}Renamed`),
      });
    }
  }
  const exported = exportedOf(source);
  for (const { start, end } of exported.edits) edits.set(start, { end, text: '' });
  if (exported.names.length > 0) {
    const names = exported.names.map(name => `${name}Renamed as ${name}`);
    edits.set(code.length, { end: code.length, text: `\nexport { ${names.join(', ')} };` });
  }
  return [...edits]
    .sort(([a], [b]) => b - a)
    .reduce((text, [start, edit]) => text.slice(0, start) + edit.text + text.slice(edit.end), code);
}

// An export written on its declaration loses its `export`, and the file exports the renamed
// declaration under its name, since `export function judgedRenamed` cannot keep it.
function exportedOf(source: SourceCode) {
  const edits = [];
  const names = new Set<string>();
  for (const node of source.ast.body) {
    const declaration = node.type === 'ExportNamedDeclaration' ? node.declaration : undefined;
    if (declaration === null || declaration === undefined) continue;
    const [start] = source.getRange(node);
    const [end] = source.getRange(declaration);
    edits.push({ start, end });
    for (const variable of source.getDeclaredVariables(declaration))
      if (variable.scope.type === 'module') names.add(variable.name);
  }
  return { edits, names: [...names] };
}

// A name declared in `declare module '…'` or `declare global` names a declaration of another
// module, as an import does, so it keeps its spelling.
function isAugmenting(variable: Scope.Variable) {
  const { block } = variable.scope;
  const type: string = block.type;
  const kind: unknown = 'kind' in block ? block.kind : undefined;
  return type === 'TSModuleDeclaration' && (kind === 'module' || kind === 'global');
}

function renamingOf(
  source: SourceCode,
  identifier: { name: string } & Parameters<SourceCode['getAncestors']>[0],
  name: string,
) {
  const parent = source.getAncestors(identifier).at(-1);
  if (parent?.type === 'Property' && parent.shorthand) return `${identifier.name}: ${name}`;
  const bare = source.getText(parent) === identifier.name;
  if (parent?.type === 'ImportSpecifier' && bare) return `${identifier.name} as ${name}`;
  if (parent?.type === 'ExportSpecifier' && bare) return `${name} as ${identifier.name}`;
  return name;
}

function parsed(code: string) {
  const linter = new Linter({ configType: 'flat' });
  const [fatal] = linter.verify(code, { languageOptions: { parser: tseslint.parser } });
  if (fatal !== undefined) throw new Error(`A case does not parse: ${fatal.message}\n${code}`);
  return linter.getSourceCode();
}

import { callStep, successAnswer } from '#core';
import type { Issue, Token } from '#core';
import type { Answered } from './answered.ts';
import { argumentsOf } from './argv.ts';
import type { Option } from './argv.ts';
import { runnerOf } from './command.ts';
import type { Runner } from './runner.ts';
import { isTable } from './table.ts';
import type { Table } from './table.ts';
import { GAP } from './limits.ts';
import { optionBeforeCommand, unknownCommand, unknownOption } from './issues.ts';

export type Routed =
  | { found: 'command'; runner: Runner; rest: readonly Token[]; before: Issue[] }
  | { found: 'group'; words: string[]; table: Table; directories: Record<string, string> }
  | { found: 'nothing'; issues: Issue[]; directories: Record<string, string> | undefined };

export function route(
  root: Table,
  tokens: readonly Token[],
  tool: string,
  roots: readonly string[],
): Routed {
  const before: Before[] = [];
  const words: string[] = [];
  const values = rootValues(tokens, roots);
  let table = root;
  for (const [index, token] of tokens.entries()) {
    if (values.has(index)) continue;
    if (token.kind !== 'positional') {
      const rooted = token.kind === 'option' && roots.includes(token.name);
      const value = values.has(index + 1) ? tokens[index + 1] : undefined;
      const taken = value === undefined ? [token] : [token, value];
      before.push({ token, call: [tool, ...words], rooted, taken });
      continue;
    }
    const entry = Object.hasOwn(table, token.value) ? table[token.value] : undefined;
    const runner = entry === undefined ? undefined : runnerOf(entry);
    if (runner !== undefined) {
      const rest = tokens.slice(index + 1);
      return { found: 'command', runner, rest, before: before.map(beforeCommand) };
    }
    if (entry === undefined || isTable(entry) === false) {
      const read = rootDirectories(tokens, roots, tool);
      const own = words.length === 0 ? read.issues : [];
      const issues = [...before.map(beforeCommand), unknownWord(tool, words, token.value), ...own];
      return { found: 'nothing', issues, directories: directoriesOf(read) };
    }
    words.push(token.value);
    table = entry;
  }
  const read = rootDirectories(tokens, roots, tool);
  if (words.length === 0) return alone(table, before, read);
  const call = [tool, ...words];
  const issues = before.map(one => (one.rooted ? unchanged(one, call) : withoutCommand(one)));
  if (issues.length > 0) return { found: 'nothing', issues, directories: directoriesOf(read) };
  return { found: 'group', words, table, directories: {} };
}

export function rootValues(tokens: readonly Token[], roots: readonly string[]): Set<number> {
  return new Set(
    tokens.flatMap((token, index) =>
      token.kind === 'option' &&
      roots.includes(token.name) &&
      token.inlineValue !== true &&
      tokens[index + 1]?.kind === 'positional'
        ? [index + 1]
        : [],
    ),
  );
}

export const commandWords = (tokens: readonly Token[], roots: readonly string[]) => {
  const values = rootValues(tokens, roots);
  return tokens.flatMap((token, index) =>
    token.kind === 'positional' && values.has(index) === false ? [token.value] : [],
  );
};

type Before = {
  token: Exclude<Token, { kind: 'positional' }>;
  call: readonly string[];
  rooted: boolean;
  taken: readonly Token[];
};

function alone(table: Table, before: readonly Before[], read: RootsRead) {
  const others = before.filter(one => one.rooted === false).map(withoutCommand);
  const issues = [...read.issues, ...others];
  if (issues.length > 0)
    return { found: 'nothing' as const, issues, directories: directoriesOf(read) };
  return { found: 'group' as const, words: [], table, directories: directoriesOf(read) ?? {} };
}

type RootsRead = ReturnType<typeof argumentsOf>;

function rootDirectories(tokens: readonly Token[], roots: readonly string[], tool: string) {
  const values = rootValues(tokens, roots);
  const taken = tokens.filter(
    (token, index) => values.has(index) || (token.kind === 'option' && roots.includes(token.name)),
  );
  const options = new Map<string, Option>(
    roots.map(name => [name, { name, type: 'string', repeats: false }]),
  );
  return argumentsOf(taken, options, { command: tool, listable: new Set() });
}

const directoriesOf = (read: RootsRead): Record<string, string> | undefined =>
  read.issues.length > 0
    ? undefined
    : Object.fromEntries(
        Object.entries(read.adx).map(([name, directory]) => [name, `${directory}`]),
      );

const rawOf = (token: Before['token']) => (token.kind === 'option' ? token.rawName : '--');

const pathOf = (token: Before['token']) => (token.kind === 'option' ? token.name : '--');

const beforeCommand = ({ token }: Before) =>
  optionBeforeCommand.at(pathOf(token), `${rawOf(token)} stands before the command`);

const withoutCommand = ({ token, call }: Before) =>
  optionBeforeCommand
    .at(pathOf(token), `${rawOf(token)} needs a command, and ${call.join(' ')} names none`)
    .next(callStep('lists the commands', call));

const unchanged = ({ token, taken }: Before, call: readonly string[]) =>
  unchangedBy(token, taken[1], call.join(' ')).next(callStep('lists the commands', call));

export function unchangedBy(
  token: Exclude<Token, { kind: 'positional' }>,
  after: Token | undefined,
  place: string,
) {
  const value =
    after?.kind === 'positional'
      ? after.value
      : token.kind === 'option' && token.inlineValue === true
        ? token.value
        : undefined;
  const was = value === undefined ? '' : ` (its value was ${value})`;
  return unknownOption.at(
    pathOf(token),
    `${rawOf(token)} changes nothing here: ${place} answers the same in every directory, so leave it out${was}`,
  );
}

function unknownWord(tool: string, words: readonly string[], word: string) {
  const call = [tool, ...words];
  const place = call.join(' ');
  return unknownCommand
    .issue(`${place} has no command ${word}`)
    .next(callStep('lists the commands', call));
}

export function listed(table: Table, call: readonly string[]): Answered {
  const commands = commandsIn(table, call);
  const width = Math.max(0, ...commands.map(({ command }) => command.length)) + GAP;
  const text = () =>
    commands.map(({ command, description }) => `${command.padEnd(width)}${description}\n`).join('');
  return { answer: successAnswer({ commands }), text };
}

export function commandsIn(
  table: Table,
  call: readonly string[],
): { command: string; description: string }[] {
  return Object.entries(table).flatMap(([word, entry]) => {
    const runner = runnerOf(entry);
    if (runner !== undefined)
      return [{ command: [...call, word].join(' '), description: runner.spec.description }];
    return isTable(entry) ? commandsIn(entry, [...call, word]) : [];
  });
}

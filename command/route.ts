/**
 * The command words of a call, walked through the command table of its tool.
 *
 * Routed, route: the command the words name with the tokens after them, a group they end at,
 * or the word the table does not hold.
 * listed: the answer of a group called alone: every command below it.
 * commandsIn: every command below a table, with its words and what it does.
 * unchangedBy: the refusal of a root's option on a call whose answer no directory changes.
 * rootValues, commandWords: the one reading of the words before a command, which `schema` shares.
 *
 * Command words come first, options after. An option before the command words is refused, and
 * reading goes on, so the answer also names the mistakes after it. The option of a root takes
 * the word after it as its value, as on a command, so a directory is never read as a command word.
 * The tool called alone takes the options of its roots, since its first steps read the directories.
 * A group called alone answers the same in every directory, so such an option changes nothing there
 * and is refused as unknown (rule 15). A refusal holds the directories the options of the call named,
 * read as the tool alone reads them, so the tool can carry them into a step to the tool alone.
 *
 * @example const routed = route(spec.commands, tokens, spec.name, ['home']);
 */
import { optionBeforeCommand, unknownCommand, unknownOption } from '../core/index.ts';
import type { Issue, Token } from '../core/index.ts';
import type { Answered } from './answered.ts';
import { argumentsOf } from './argv.ts';
import type { Option } from './argv.ts';
import { runnerOf } from './command.ts';
import type { Runner } from './runner.ts';
import { isTable } from './table.ts';
import type { Table } from './table.ts';

/**
 * `directories` holds the directory each root option of the call gave, by its root; a refusal holds
 * none when such an option came twice or without a value, since the call then names no directory.
 */
export type Routed =
  | { found: 'command'; runner: Runner; rest: readonly Token[]; before: Issue[] }
  | { found: 'group'; words: string[]; table: Table; directories: Record<string, string> }
  | { found: 'nothing'; issues: Issue[]; directories: Record<string, string> | undefined };

/** Two spaces between the longest command and what it does. */
const GAP = 2;

/**
 * @param root - the command table of the tool
 * @param tokens - every token of the call
 * @param tool - the name of the tool, the first word of every command it names
 * @param roots - the option of each root a call can move, without its dashes
 * @returns the command with the tokens after it and the issues before it, the group the words
 * end at, or the issues when there is no command; such a list holds at least one
 */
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
      before.push({ token, place: [tool, ...words].join(' '), rooted, taken });
      continue;
    }
    // A key the table holds as its own, so a word such as toString finds no command.
    const entry = Object.hasOwn(table, token.value) ? table[token.value] : undefined;
    const runner = entry === undefined ? undefined : runnerOf(entry);
    if (runner !== undefined) {
      const rest = tokens.slice(index + 1);
      return { found: 'command', runner, rest, before: before.map(beforeCommand) };
    }
    if (entry === undefined || isTable(entry) === false) {
      const read = rootDirectories(tokens, roots, tool);
      // At the tool alone, whose answer reads the directory, a root option that names none is wrong.
      const own = words.length === 0 ? read.issues : [];
      const issues = [...before.map(beforeCommand), unknownWord(tool, words, token.value), ...own];
      return { found: 'nothing', issues, directories: directoriesOf(read) };
    }
    words.push(token.value);
    table = entry;
  }
  const read = rootDirectories(tokens, roots, tool);
  if (words.length === 0) return alone(table, before, read);
  const group = [tool, ...words].join(' ');
  const issues = before.map(one => (one.rooted ? unchanged(one, group) : withoutCommand(one)));
  if (issues.length > 0) return { found: 'nothing', issues, directories: directoriesOf(read) };
  return { found: 'group', words, table, directories: {} };
}

/**
 * The one reading of the words before a command: the option of a root without `=` takes the
 * word after it as its value, so that word is no command word.
 *
 * @param tokens - every token of the call
 * @param roots - the option of each root a call can move, without its dashes
 * @returns the index of each token that is the value of a root option
 */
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

/**
 * @param tokens - every token of the call
 * @param roots - the option of each root a call can move, without its dashes
 * @returns the command words of the call, in their order, without the values of root options
 */
export const commandWords = (tokens: readonly Token[], roots: readonly string[]) => {
  const values = rootValues(tokens, roots);
  return tokens.flatMap((token, index) =>
    token.kind === 'positional' && values.has(index) === false ? [token.value] : [],
  );
};

/**
 * An option before the command words, the words of the level it stood at, whether it is the
 * option of a root, and its tokens, with the word it took as its value.
 */
type Before = {
  token: Exclude<Token, { kind: 'positional' }>;
  place: string;
  rooted: boolean;
  taken: readonly Token[];
};

// The tool called alone reads the options of its roots as a command reads them, so a missing
// value or a second one is refused alike; any other option needs a command.
function alone(table: Table, before: readonly Before[], read: RootsRead) {
  const others = before.filter(one => one.rooted === false).map(withoutCommand);
  const issues = [...read.issues, ...others];
  if (issues.length > 0)
    return { found: 'nothing' as const, issues, directories: directoriesOf(read) };
  return { found: 'group' as const, words: [], table, directories: directoriesOf(read) ?? {} };
}

type RootsRead = ReturnType<typeof argumentsOf>;

// Every option of a root in the call, with the word it took, read as a command reads them.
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

// An option given twice or without a value names no directory the call could carry.
const directoriesOf = (read: RootsRead): Record<string, string> | undefined =>
  read.issues.length > 0
    ? undefined
    : Object.fromEntries(
        Object.entries(read.adx).map(([name, directory]) => [name, `${directory}`]),
      );

const rawOf = (token: Before['token']) => (token.kind === 'option' ? token.rawName : '--');

const pathOf = (token: Before['token']) => (token.kind === 'option' ? token.name : '--');

// Before a command, the issue gets the call that shows what the command takes, as every issue
// of its arguments does.
const beforeCommand = ({ token }: Before) =>
  optionBeforeCommand.at(pathOf(token), `${rawOf(token)} stands before the command`);

// With no command, the issue names the call that lists the commands of the level it stood at.
const withoutCommand = ({ token, place }: Before) =>
  optionBeforeCommand
    .at(pathOf(token), `${rawOf(token)} needs a command, and ${place} names none`)
    .command({ description: 'lists the commands', command: place });

// A group answers the same in every directory, so the option of a root changes nothing there,
// wherever it stood among the words of the group.
const unchanged = ({ token, taken }: Before, group: string) =>
  unchangedBy(token, taken[1], group).command({
    description: 'lists the commands',
    command: group,
  });

/**
 * One issue per option, each naming its value, as a command answers an option it does not take.
 *
 * @param token - the option of a root, as the call wrote it
 * @param after - the word it took as its value, if any
 * @param place - the call whose answer no directory changes, such as `hello friends`
 * @returns UNKNOWN_OPTION for the option of a root on that call, which says to leave it out
 */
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
  const place = [tool, ...words].join(' ');
  return unknownCommand
    .issue(`${place} has no command ${word}`)
    .command({ description: 'lists the commands', command: place });
}

/**
 * @param table - the table of the group, the whole table for the tool alone
 * @param words - the words of the group, the tool's name first
 * @returns every command below the group, each with its words and what it does
 */
export function listed(table: Table, words: readonly string[]): Answered {
  const commands = commandsIn(table, words);
  const width = Math.max(0, ...commands.map(({ command }) => command.length)) + GAP;
  const text = () =>
    commands.map(({ command, description }) => `${command.padEnd(width)}${description}\n`).join('');
  return { answer: { ok: true, result: { commands } }, text };
}

/**
 * @param table - the table of a group, or of the tool
 * @param words - the words before the table's own
 * @returns each command below it, in the order of the table
 */
export function commandsIn(
  table: Table,
  words: readonly string[],
): { command: string; description: string }[] {
  return Object.entries(table).flatMap(([word, entry]) => {
    const runner = runnerOf(entry);
    if (runner !== undefined)
      return [{ command: [...words, word].join(' '), description: runner.spec.description }];
    return isTable(entry) ? commandsIn(entry, [...words, word]) : [];
  });
}

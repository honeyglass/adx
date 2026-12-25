import { declaration } from '#core';
import type { Issue } from '#core';
import { runnerOf } from './command.ts';
import type { Act, RootOption, Sources } from '#core';
import type { Runner, Through } from './runner.ts';
import { ONE_WORD } from './limits.ts';

export type Table = { readonly [word: string]: object };

export const isWord = (key: string) => ONE_WORD.test(key);

export const isTable = (value: object): value is Table =>
  Object.values(value).every(entry => typeof entry === 'object' && entry !== null);

export function placeAll(
  table: Table,
  tool: {
    name: string;
    through: Through;
    sources: Sources;
    roots: readonly RootOption[];
    act: Act;
  },
  words: readonly string[] = [],
) {
  for (const [word, entry] of Object.entries(table)) {
    const runner = runnerOf(entry);
    const { through, sources, roots, act } = tool;
    const called = [...words, word].join(' ');
    const place = { tool: tool.name, words: called, through, sources, roots, act };
    if (runner !== undefined) runner.places.push(place);
    else if (isTable(entry)) placeAll(entry, tool, [...words, word]);
  }
}

export function declarationIssues(table: Table): Issue[] {
  return [...keyIssues(table, []), ...[...runnersIn(table)].flatMap(runnerIssues)];
}

export function runnersIn(table: Table): Set<Runner> {
  const runners = Object.values(table).flatMap(entry => {
    const runner = runnerOf(entry);
    if (runner !== undefined) return [runner];
    return isTable(entry) ? [...runnersIn(entry)] : [];
  });
  return new Set(runners);
}

function keyIssues(table: Table, words: readonly string[]): Issue[] {
  return Object.entries(table).flatMap(([word, entry]) => {
    const issues: Issue[] = isWord(word) ? [] : [badKey(word, words)];
    if (runnerOf(entry) === undefined && isTable(entry))
      issues.push(...keyIssues(entry, [...words, word]));
    return issues;
  });
}

function badKey(word: string, words: readonly string[]) {
  const where = words.length === 0 ? 'the table' : `the group ${words.join(' ')}`;
  const message = `the key ${JSON.stringify(word)} of ${where} is no word of letters, digits and -`;
  return declaration.issue(message);
}

function runnerIssues(runner: Runner): Issue[] {
  const places = runner.places.map(({ tool, words }) => `${tool} ${words}`);
  const own = [...runner.clashes(), ...runner.exampleIssues()];
  if (places.length < 2) return own;
  const twice = declaration.issue(`one command stands at ${places.join(' and at ')}`);
  return [twice, ...own];
}

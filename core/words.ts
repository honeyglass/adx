/**
 * A command a tool names, split into the words a shell would pass the program.
 *
 * wordsOf: the words of one plain call, or undefined for a line that is no plain call.
 *
 * The test kit reads a command a tool names with wordsOf, and the answer checks a step written by
 * hand. This file decides; words.unbash.ts only reads the line, so a swap of unbash touches that
 * file only. A plain call is one simple command, run in the foreground, whose words are text and
 * quotes of text and nothing else: no pipe, list, redirect, assignment, expansion, glob, brace or
 * comment, outside quotes no sign but those adx writes bare, so neither a `~` nor zsh's `=` or
 * `x#y`, and nothing before or after the command but spaces and tabs. The agent that runs any
 * other line word for word would run something else than one call of the tool. A line whose words
 * differ between common shells is no plain call either: one with a control character outside
 * quotes, or with a backslash at its end, which dash and bash 5 keep and bash 3.2 and zsh drop. A
 * word in `$'...'` counts only in the one form adx writes, quoted() of its value: bash, zsh and
 * ksh read that form alike, and differ on other escapes.
 *
 * @example wordsOf("hello greet --name 'Ada O'\\''Hara'"); // ['hello', 'greet', '--name', "Ada O'Hara"]
 */
import { quoted } from './words.quote.ts';
import { parsed } from './words.unbash.ts';
import type { Word, WordPart } from './words.unbash.ts';
import {
  BARE,
  LINE_BLANK,
  WORD_CONTROL,
  QUOTED_PLACEHOLDER,
  TRAILING_BACKSLASH,
} from './limits.ts';

/** @returns the words of the line, or undefined when the line is no plain call */
export function wordsOf(line: string): string[] | undefined {
  const words = commandWords(line);
  if (words === undefined || TRAILING_BACKSLASH.test(line)) return undefined;
  if (WORD_CONTROL.test(outsideQuotes(line, words))) return undefined;
  return words.map(word => word.value);
}

function commandWords(line: string) {
  const { statements, errors } = parsed(line);
  const [statement, ...more] = statements;
  if (statement === undefined || more.length > 0) return undefined;
  if (errors > 0 || statement.background) return undefined;
  // unbash makes no node of a comment or a blank line, so only the text around the statement
  // shows one that stands outside it
  if (LINE_BLANK.test(line.slice(0, statement.pos) + line.slice(statement.end)) === false) {
    return undefined;
  }
  const { simpleCommand } = statement;
  if (simpleCommand === undefined) return undefined;
  if (simpleCommand.assignments > 0 || simpleCommand.redirects > 0) return undefined;
  const { words } = simpleCommand;
  return words.length > 0 && words.every(isText) ? words : undefined;
}

// Each sign outside quotes stands in the word's text as written, and the shell may expand it.
function isText({ text, value, parts }: Word) {
  if (parts.some(part => part.kind === 'ansi-c-quoted')) return quoted(value) === text;
  const read = parts
    .map(part => (part.kind === 'literal' ? escapedAsQuoted(part.text) : QUOTED_PLACEHOLDER))
    .join('');
  return parts.every(isTextPart) && BARE.test(read);
}

// A backslash quotes the sign after it, as single and double quotes do (POSIX 2.2.1).
const escapedAsQuoted = (text: string) => text.replace(/\\[\s\S]/g, QUOTED_PLACEHOLDER);

function isTextPart(part: WordPart) {
  if (part.kind === 'literal' || part.kind === 'single-quoted') return true;
  return part.kind === 'double-quoted' && part.parts.every(child => child.kind === 'literal');
}

// The characters of the line that stand in no quotes, by the places of the parts in the line.
function outsideQuotes(line: string, words: readonly Word[]) {
  const inQuotes = words.flatMap(word => word.parts.filter(part => part.kind !== 'literal'));
  return [...line.split('').entries()]
    .filter(([at]) => inQuotes.every(part => at < part.pos || at >= part.end))
    .map(([, char]) => char)
    .join('');
}

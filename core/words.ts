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
  if (LINE_BLANK.test(line.slice(0, statement.pos) + line.slice(statement.end)) === false) {
    return undefined;
  }
  const { simpleCommand } = statement;
  if (simpleCommand === undefined) return undefined;
  if (simpleCommand.assignments > 0 || simpleCommand.redirects > 0) return undefined;
  const { words } = simpleCommand;
  return words.length > 0 && words.every(isText) ? words : undefined;
}

function isText({ text, value, parts }: Word) {
  if (parts.some(part => part.kind === 'ansi-c-quoted')) return quoted(value) === text;
  const read = parts
    .map(part => (part.kind === 'literal' ? escapedAsQuoted(part.text) : QUOTED_PLACEHOLDER))
    .join('');
  return parts.every(isTextPart) && BARE.test(read);
}

const escapedAsQuoted = (text: string) => text.replace(/\\[\s\S]/g, QUOTED_PLACEHOLDER);

function isTextPart(part: WordPart) {
  if (part.kind === 'literal' || part.kind === 'single-quoted') return true;
  return part.kind === 'double-quoted' && part.parts.every(child => child.kind === 'literal');
}

function outsideQuotes(line: string, words: readonly Word[]) {
  const inQuotes = words.flatMap(word => word.parts.filter(part => part.kind !== 'literal'));
  return [...line.split('').entries()]
    .filter(([at]) => inQuotes.every(part => at < part.pos || at >= part.end))
    .map(([, char]) => char)
    .join('');
}

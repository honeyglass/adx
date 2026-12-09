/**
 * The statements of a shell line as unbash reads them, the one file of core/ that imports unbash.
 *
 * parsed: the statements of a line, and how many errors unbash met reading it.
 * Statement, SimpleCommand, Word, WordPart: a statement at its place in the line, its simple
 * command, a word of that command, and a part of a word at its place.
 *
 * This file translates unbash's parse into these types and decides nothing; words.ts decides
 * which line is a plain call. A place counts UTF-16 code units, as an index into the line does.
 * unbash makes no node of a comment, so none of these types holds one.
 *
 * @example const { statements, errors } = parsed('hello greet --name Ada');
 */
import { parse } from 'unbash';
import type * as unbash from 'unbash';

/** A statement of a line, at its place in the line. */
export interface Statement {
  readonly pos: number;
  readonly end: number;
  /** Whether it ends in `&`, so the shell runs it without waiting for it. */
  readonly background: boolean;
  /**
   * Its command when that is a simple one; undefined for any other command, such as a pipeline, a
   * list, a compound command or a function.
   */
  readonly simpleCommand: SimpleCommand | undefined;
}

/** The words of a simple command, and how many assignments and redirects stand among them. */
export interface SimpleCommand {
  /** The words in the order of the line, the name of the program first. */
  readonly words: readonly Word[];
  readonly assignments: number;
  /** The redirects, here-documents and here-strings included. */
  readonly redirects: number;
}

/** A word of a simple command, and its parts. */
export interface Word {
  /** The word as the line writes it. */
  readonly text: string;
  /** The word as the shell passes it on. */
  readonly value: string;
  /** Its parts in the order of the line; a word with no quote and no expansion is one literal. */
  readonly parts: readonly WordPart[];
}

/** A part of a word as the line writes it, at its place in the line. */
export interface WordPart {
  /** Text outside quotes, text in single, double or ANSI-C quotes, or any other, such as a glob. */
  readonly kind: 'literal' | 'single-quoted' | 'double-quoted' | 'ansi-c-quoted' | 'other';
  readonly text: string;
  readonly pos: number;
  readonly end: number;
  /** The parts between double quotes; none for any other kind. */
  readonly parts: readonly WordPart[];
}

/**
 * @param line - the text a shell would read
 * @returns each statement of the line, and how many errors unbash met reading it
 */
export function parsed(line: string) {
  const script = parse(line);
  return { statements: script.commands.map(statementOf), errors: script.errors?.length ?? 0 };
}

function statementOf({ pos, end, background, command }: unbash.Statement): Statement {
  const simpleCommand = command.type === 'Command' ? simpleCommandOf(command) : undefined;
  return { pos, end, background: background === true, simpleCommand };
}

// unbash keeps the assignments and redirects before the name in prefix, and the words, the
// assignments and the redirects after it in suffix.
function simpleCommandOf({ prefix, name, suffix }: unbash.Command): SimpleCommand {
  const items = [...prefix, ...(name === undefined ? [] : [name]), ...suffix];
  const kinds = items.map(itemKindOf);
  return {
    words: items.flatMap(item => (item.type === 'Word' ? [wordOf(item)] : [])),
    assignments: kinds.filter(kind => kind === 'assignment').length,
    redirects: kinds.filter(kind => kind === 'redirect').length,
  };
}

// A kind a later unbash adds fails the typecheck here, and at runtime counts as a redirect, so it
// is never taken for a word.
function itemKindOf(item: unbash.CommandArgument | unbash.Redirection) {
  switch (item.type) {
    case 'Word':
      return 'word';
    case 'Assignment':
      return 'assignment';
    case 'Redirect':
    case 'HereString':
    case 'HereDoc':
      return 'redirect';
    default:
      item satisfies never;
      return 'redirect';
  }
}

// unbash gives no parts for a word that is one literal.
function wordOf({ text, value, pos, end, parts }: unbash.Word): Word {
  const literal: WordPart = { kind: 'literal', text, pos, end, parts: [] };
  return {
    text,
    value,
    parts: parts === undefined || parts.length === 0 ? [literal] : parts.map(partOf),
  };
}

function partOf(part: unbash.WordPart): WordPart {
  const { text, pos, end } = part;
  const parts = part.type === 'DoubleQuoted' ? part.parts.map(partOf) : [];
  return { kind: kindOf(part.type), text, pos, end, parts };
}

function kindOf(type: unbash.WordPart['type']): WordPart['kind'] {
  if (type === 'Literal') return 'literal';
  if (type === 'SingleQuoted') return 'single-quoted';
  if (type === 'DoubleQuoted') return 'double-quoted';
  if (type === 'AnsiCQuoted') return 'ansi-c-quoted';
  return 'other';
}

import { parse } from 'unbash';
import type * as unbash from 'unbash';

export interface Statement {
  readonly pos: number;
  readonly end: number;
  readonly background: boolean;
  readonly simpleCommand: SimpleCommand | undefined;
}

export interface SimpleCommand {
  readonly words: readonly Word[];
  readonly assignments: number;
  readonly redirects: number;
}

export interface Word {
  readonly text: string;
  readonly value: string;
  readonly parts: readonly WordPart[];
}

export interface WordPart {
  readonly kind: 'literal' | 'single-quoted' | 'double-quoted' | 'ansi-c-quoted' | 'other';
  readonly text: string;
  readonly pos: number;
  readonly end: number;
  readonly parts: readonly WordPart[];
}

export function parsed(line: string) {
  const script = parse(line);
  return { statements: script.commands.map(statementOf), errors: script.errors?.length ?? 0 };
}

function statementOf({ pos, end, background, command }: unbash.Statement): Statement {
  const simpleCommand = command.type === 'Command' ? simpleCommandOf(command) : undefined;
  return { pos, end, background: background === true, simpleCommand };
}

function simpleCommandOf({ prefix, name, suffix }: unbash.Command): SimpleCommand {
  const items = [...prefix, ...(name === undefined ? [] : [name]), ...suffix];
  const kinds = items.map(itemKindOf);
  return {
    words: items.flatMap(item => (item.type === 'Word' ? [wordOf(item)] : [])),
    assignments: kinds.filter(kind => kind === 'assignment').length,
    redirects: kinds.filter(kind => kind === 'redirect').length,
  };
}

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
      // A kind a later unbash adds counts as a redirect, so it never passes for a word.
      item satisfies never;
      return 'redirect';
  }
}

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

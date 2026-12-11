// Guide, "A checker over a codebase": your own module, the house rules and the function that
// finds them in a Go file, one line at a time.
import { createHash } from 'node:crypto';

export const RULES = ['error-wrap', 'no-naked-return', 'ctx-first'] as const;

// What each rule finds in one line of Go, and what the finding tells the caller to do.
const CHECKS = {
  'error-wrap': {
    // a call with %w wraps an error already, whatever %v prints beside it
    finds: (line: string) =>
      /fmt\.Errorf\(.*%v.*\berr\)/.test(line) && line.includes('%w') === false,
    message: 'wrap the error with %w, so the caller can unwrap it',
  },
  'no-naked-return': {
    finds: (line: string) => /\breturn\s*(?:}|$)/.test(line),
    message: 'return the values by name, not by a bare return',
  },
  'ctx-first': {
    finds: (line: string) => /^func .*\(.+, ctx context\.Context/.test(line),
    message: 'take ctx context.Context as the first parameter',
  },
};

/**
 * @param file - the path of the file, relative to the module
 * @param text - the Go source
 * @param only - the rules to check; all of them when it is empty
 * @returns one finding per rule and line, in the order of the lines
 */
export function lint(file: string, text: string, only: readonly string[]) {
  const rules = only.length === 0 ? RULES : RULES.filter(rule => only.includes(rule));
  const lines = text.split(/\r?\n/);
  return lines.flatMap((code, index) =>
    rules
      .filter(rule => CHECKS[rule].finds(code))
      .map(rule => ({
        id: idOf(rule, file, index + 1),
        rule,
        file,
        line: index + 1,
        message: CHECKS[rule].message,
        source: sourceOf(lines, index),
      })),
  );
}

// The same rule, file and line give the same id on every run, so a later call can name it.
const idOf = (rule: string, file: string, line: number) =>
  `f-${createHash('sha256').update(`${rule}:${file}:${line}`).digest('hex').slice(0, 6)}`;

// The line and the two before it, each after its number, without the indentation they share.
function sourceOf(lines: readonly string[], index: number) {
  const first = Math.max(0, index - 2);
  const around = lines.slice(first, index + 1);
  const indents = around
    .filter(line => line.trim() !== '')
    .map(line => line.length - line.trimStart().length);
  const shared = Math.min(...indents);
  return around.map((line, i) => `${first + i + 1}\t${line.slice(shared)}`).join('\n');
}

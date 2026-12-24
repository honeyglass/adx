/**
 * The marked tests of a TAP report, as Node's test runner writes it with --test-reporter=tap.
 *
 * Marked, markedIn: a test with the directive SKIP or TODO, and each such test of a report.
 *
 * A subtest stands four spaces deeper than its parent, and `# Subtest:` names it before its
 * test point. The reporter writes \ and # of a name as \\ and \#.
 *
 * @example const marked = markedIn(stdout);
 */

export type Marked = { name: string; skip?: string | true; todo?: string | true };

/** @returns each test of the report with the directive SKIP or TODO, named after the tests it stands in, and its reason */
export function markedIn(tap: string): Marked[] {
  const parents: string[] = [];
  const marked: Marked[] = [];
  for (const line of tap.split('\n')) {
    const depth = (line.length - line.trimStart().length) / 4;
    const subtest = /^\s*# Subtest: (.*)$/.exec(line);
    if (subtest !== null) {
      parents.splice(depth, Infinity, unescaped(subtest[1] ?? ''));
      continue;
    }
    const point = /^\s*(?:not )?ok \d+ - (.*?)(?: # (SKIP|TODO)(?: (.*))?)?$/.exec(line);
    if (point === null) continue;
    parents.length = depth;
    const [, own = '', directive, reason] = point;
    if (directive === undefined) continue;
    const name = [...parents, unescaped(own)].join(' > ');
    const why = reason === undefined || reason === '' ? true : unescaped(reason);
    marked.push(directive === 'SKIP' ? { name, skip: why } : { name, todo: why });
  }
  return marked;
}

const unescaped = (text: string) => text.replace(/\\([\\#])/g, '$1');

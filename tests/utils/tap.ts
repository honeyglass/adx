/**
 * The test points of a TAP report, as Node's test runner writes it with --test-reporter=tap.
 *
 * TestPoint, testPointsIn: one test's line, named after the tests it stands in, and every one.
 * Marked, markedIn: a test with the directive SKIP or TODO, and each such test of a report.
 *
 * A subtest stands four spaces deeper than its parent, and `# Subtest:` names it before its
 * test point. The reporter writes \ and # of a name as \\ and \#.
 *
 * @example const marked = markedIn(stdout);
 */

/** One `ok` or `not ok` line of the report, TAP's own word for it. */
export type TestPoint = {
  /** The names of the tests it stands in and its own, joined by ' > '. */
  name: string;
  /** 0 for a test of the file, 1 for its subtest, and so on. */
  depth: number;
  ok: boolean;
  directive?: 'SKIP' | 'TODO';
  reason?: string;
};

export type Marked = { name: string; skip?: string | true; todo?: string | true };

/** @returns each test point of the report, in its order */
export function testPointsIn(tap: string): TestPoint[] {
  const parents: string[] = [];
  const points: TestPoint[] = [];
  for (const line of tap.split('\n')) {
    const depth = (line.length - line.trimStart().length) / 4;
    const subtest = /^\s*# Subtest: (.*)$/.exec(line);
    if (subtest !== null) {
      parents.splice(depth, Infinity, unescaped(subtest[1] ?? ''));
      continue;
    }
    const point = /^\s*(not )?ok \d+ - (.*?)(?: # (SKIP|TODO)(?: (.*))?)?$/.exec(line);
    if (point === null) continue;
    parents.length = depth;
    const [, not, name = '', directive, reason] = point;
    const path = [...parents, unescaped(name)].join(' > ');
    const marked: Pick<TestPoint, 'directive'> =
      directive === 'SKIP' || directive === 'TODO' ? { directive } : {};
    const why = reason === undefined || reason === '' ? {} : { reason: unescaped(reason) };
    points.push({ name: path, depth, ok: not === undefined, ...marked, ...why });
  }
  return points;
}

/** @returns each test of the report with the directive SKIP or TODO, and its reason */
export function markedIn(tap: string): Marked[] {
  return testPointsIn(tap).flatMap(({ name, directive, reason }) => {
    if (directive === undefined) return [];
    const why = reason ?? true;
    return [directive === 'SKIP' ? { name, skip: why } : { name, todo: why }];
  });
}

const unescaped = (text: string) => text.replace(/\\([\\#])/g, '$1');

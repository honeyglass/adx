/**
 * The judge of a page's task: one file against the page's example, by adx's own programs.
 *
 * judge, Verdict: the function the tests import, and what it answers.
 * The command line, node tests/utils/judge.ts <page> <example> <transcript>: the one way the docs
 * workflow hands a model's file to the judge, read from the transcript of the run that wrote it.
 *
 * A file is judged in the project the quickstart builds: package.json of type module, a tsconfig
 * that extends adx's base and names the one file, and adx with its peers linked from this
 * repository in place of the install. An answer lies there alone; an example runs in a copy of
 * proto/, so what it imports and reads lies where it lies today. The checks: the typecheck; for a
 * tool, adxcheck run with the page's samples from fixtures.ts, and the answer meets every rule the
 * example's run meets; for a test file, its run passes and holds a passing subtest for each check
 * conformance registers.
 *
 * The function the tests import runs plainly what its caller passes, as every e2e test runs the
 * proto tools. The command line always runs a model's file through judge.sandbox.ts, refuses off
 * macOS and where the sandbox cannot be applied, and never falls back to a plain run. It judges an
 * answer only when the page's own example passes in the same sandbox, which opens no socket, and
 * else refuses without running the answer (exit 2, as every refusal). It reads the
 * transcript as an allow-list: the init event with no tool and no MCP server, then the assistant's
 * text, the state of the rate limit, and one result with no refused tool call. That check comes
 * after the run that wrote the answer: it keeps such an answer from being judged and run, and
 * undoes nothing that run did.
 *
 * @example const verdict = await judge('docs/effects.md', 'proto/examples/effect.ts');
 */
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, sep } from 'node:path';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { trySync$ } from '@honeyglass/utils/ts';
import { read, tool } from '@honeyglass/adx';
import { conformance } from '@honeyglass/adx/test';
import { z } from 'zod';
import { answerSchema, Issue } from './answer.schema.ts';
import { FIXTURES } from './fixtures.ts';
import { probe } from './judge.sandbox.ts';
import { AssistantEvent, InitEvent, RateLimitEvent, ResultEvent, Rules } from './judge.schema.ts';
import { program } from './program.ts';
import { testPointsIn } from './tap.ts';
import type { TestPoint } from './tap.ts';

const ROOT = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));

const ADXCHECK = join(
  ROOT,
  String(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).bin.adxcheck),
);

const TSC = join(ROOT, 'node_modules/typescript/bin/tsc');

const LAUNCHER = fileURLToPath(new URL('./judge.sandbox.ts', import.meta.url));

/** A definition: what the quickstart's install adds beside adx (quickstart.md, "Install"). */
const PEERS = ['zod', '@honeyglass/utils', 'typescript', '@types/node'];

/** Two minutes for one run, as docs.e2e.spec.ts gives adxcheck: only a hang reaches it. */
const RUN_MS = 120_000;

/** A test file by its name, as proto.e2e.spec.ts finds the tests inside proto/. */
const TEST = /\.test\.ts$/;

/** Message parts the content of an assistant event may have in a run without tools. */
const SAID = new Set(['text', 'thinking']);

/** The lines of adxcheck's report that say a rule holds: met, and for the skill, named. */
const HELD = new Set(['met', 'named']);

export type Verdict = {
  ok: boolean;
  /** One line per finding, each naming the page and what to do. */
  findings: string[];
  /** The rule lines of the judged file, and with an answer the example's beside each. */
  lines: string[];
};

type Line = { rule: string; status: string; reason?: string | undefined };

/** What the checks of one file found; `points` for a test file, `lines` for a tool. */
type Checked = {
  errors: string[];
  issues: z.infer<typeof Issue>[];
  failed: string | null;
  lines: Line[];
  points: TestPoint[] | null;
};

/** One start of Node: its options, the file it runs, and the file's arguments. */
type Run = { nodeOptions: string[]; file: string; argv: string[] };

/** How the judge starts Node for a file in its scratch directory: plainly, or in the sandbox. */
type Start = (scratch: string, run: Run) => Run;

// The function the tests import: what its caller passes, as every e2e test runs the proto tools.
const plain: Start = (_, run) => run;

// The command line: every run of a model's file inside the sandbox.
const sandboxed: Start = (scratch, { nodeOptions, file, argv }) => ({
  nodeOptions: [],
  file: LAUNCHER,
  argv: [scratch, ...nodeOptions, file, ...argv],
});

// One check per example and way of start in a process: answers to one page share it.
const examples = new Map<string, Promise<Checked>>();

// The checks conformance registers, recorded once per process.
let registered: Promise<string[]> | undefined;

/**
 * The function the tests import. It runs plainly what its caller passes; the command line below
 * is the one way the docs workflow hands it a model's file.
 *
 * @param page - the page's path from the root, the key of its fixture
 * @param example - the path from the root of the file the page names as its example
 * @param answer - the text of an answer; without it, the example is judged
 * @returns the verdict; it never rejects but on a run that hangs
 */
export function judge(page: string, example: string, answer?: string): Promise<Verdict> {
  return verdictOf(page, example, answer ?? null, plain);
}

async function verdictOf(page: string, example: string, answer: string | null, start: Start) {
  const ofExample = checkedOnce(page, example, start);
  const checks = await checksOfKit();
  if (answer === null) {
    return verdictFor(page, `its example ${example}`, await ofExample, null, checks);
  }
  const name = TEST.test(example) ? 'answer.test.ts' : 'answer.ts';
  const ofAnswer = inScratch(scratch =>
    checked(scratch, projectOf(scratch, name, answer), name, page, start),
  );
  const [base, own] = await Promise.all([ofExample, ofAnswer]);
  const failed = verdictFor(page, `its example ${example}`, base, null, checks);
  if (failed.ok === false) {
    const why = failed.findings.join('; ');
    return { ...failed, findings: [`${page} its example fails the judge: fix it first: ${why}`] };
  }
  return verdictFor(page, 'its answer', own, base, checks);
}

function checkedOnce(page: string, example: string, start: Start) {
  const key = `${page}\n${example}\n${start === plain ? 'plain' : 'sandboxed'}`;
  const known = examples.get(key);
  if (known !== undefined) return known;
  const made = inScratch(scratch =>
    checked(scratch, projectOf(scratch, example, null), example, page, start),
  );
  examples.set(key, made);
  return made;
}

/**
 * A definition, read from the kit itself: the name of each check conformance registers as a
 * subtest (kit/checks.probes.ts, PROBES, and kit/checks.ts, checksOf), recorded from conformance
 * over a tool of one command, its checks not run.
 */
function checksOfKit() {
  registered ??= (async () => {
    const names: string[] = [];
    const recorder = {
      test: async (name: string) => void names.push(name),
      after: () => undefined,
      todo: () => undefined,
    };
    const greet = read({
      description: 'greets a person',
      input: z.object({ name: z.string().describe('who to greet') }),
      output: z.object({ greeting: z.string() }),
      example: { name: 'Ada' },
      run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
    });
    const recorded = tool({
      name: 'recorded',
      version: '0.0.0',
      description: 'names the checks of conformance',
      commands: { greet },
    });
    // conformance asks of its test only test, after and todo, which the recorder has
    await conformance(recorder as unknown as TestContext, recorded);
    return names;
  })();
  return registered;
}

// Runs the work in a fresh scratch directory of the judge, removed after it: a session for the
// typecheck and one for a test file, each the only place its run writes, and one for adxcheck's.
async function inScratch<T>(work: (scratch: string) => Promise<T>) {
  const scratch = realpathSync(mkdtempSync(join(tmpdir(), 'adx-judge-')));
  try {
    for (const directory of ['home', 'runs', 'tsc/home', 'tsc/tmp', 'test/home', 'test/tmp'])
      mkdirSync(join(scratch, directory), { recursive: true });
    return await work(scratch);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

// The quickstart's project, with the answer alone in it, or with a copy of proto/ for an example.
function projectOf(scratch: string, file: string, answer: string | null) {
  const project = join(scratch, 'project');
  mkdirSync(join(project, 'node_modules', '@honeyglass'), { recursive: true });
  mkdirSync(join(project, 'node_modules', '@types'));
  symlinkSync(ROOT, join(project, 'node_modules', '@honeyglass', 'adx'));
  for (const peer of PEERS)
    symlinkSync(
      realpathSync(join(ROOT, 'node_modules', peer)),
      join(project, 'node_modules', peer),
    );
  writeFileSync(join(project, 'package.json'), '{ "type": "module" }\n');
  const config = { extends: '@honeyglass/adx/tsconfig.json', files: [file] };
  writeFileSync(join(project, 'tsconfig.json'), `${JSON.stringify(config)}\n`);
  if (answer === null) cpSync(join(ROOT, 'proto'), join(project, 'proto'), { recursive: true });
  else writeFileSync(join(project, file), answer);
  return project;
}

// The checks of one file of a project.
async function checked(
  scratch: string,
  project: string,
  file: string,
  page: string,
  start: Start,
): Promise<Checked> {
  const session = (name: string) => ({
    home: join(scratch, name, 'home'),
    env: { TMPDIR: join(scratch, name, 'tmp') },
  });
  const tsc = start(scratch, { nodeOptions: [], file: TSC, argv: ['-p', project, '--noEmit'] });
  const typed = await ran(tsc, { ...session('tsc'), cwd: project });
  const errors = typed.exitCode === 0 ? [] : linesOf(typed.stdout + typed.stderr);
  const path = join(project, file);
  if (TEST.test(file)) {
    const directory = dirname(file);
    const cwd = join(
      project,
      directory === 'proto' || directory === '.' ? directory : dirname(directory),
    );
    const test = start(scratch, { nodeOptions: ['--test-reporter=tap'], file: path, argv: [] });
    const tested = await ran(test, { ...session('test'), cwd });
    const points = testPointsIn(tested.stdout);
    const failed = tested.exitCode === 0 ? null : firstFailed(points);
    return { errors, issues: [], failed, lines: [], points };
  }
  const tool = start(scratch, { nodeOptions: [], file: path, argv: [] });
  const words = [process.execPath, ...tool.nodeOptions, tool.file, ...tool.argv];
  const args = ['run', '--output', 'json', ...samplesOf(page), '--', ...words];
  const runs = { home: join(scratch, 'home'), env: { TMPDIR: join(scratch, 'runs') } };
  const report = await program(ADXCHECK, args, { ...runs, cwd: project, timeout: RUN_MS });
  return { errors, failed: null, points: null, ...adxcheckOf(report.stdout) };
}

function ran(run: Run, call: { home: string; env: Record<string, string>; cwd: string }) {
  return program(run.file, run.argv, { ...call, nodeOptions: run.nodeOptions, timeout: RUN_MS });
}

// The samples of the page's example as adxcheck's options, each folder from the root.
function samplesOf(page: string): string[] {
  const { seed = {}, skillFile } = FIXTURES[page]?.samples ?? {};
  const seeds = Object.entries(seed).flatMap(([root, folder]) =>
    folder === undefined ? [] : ['--seed', `${root}=${join(ROOT, folder)}`],
  );
  return skillFile === undefined ? seeds : [...seeds, '--skill-file', join(ROOT, skillFile)];
}

// adxcheck's answer: the rule lines when every probed rule is met, else its issues.
function adxcheckOf(stdout: string): Pick<Checked, 'issues' | 'lines'> {
  const json = trySync$(() => JSON.parse(stdout) as unknown);
  const answer = answerSchema(Rules).safeParse(json.data);
  if (json.error !== null || answer.success === false) {
    const message = `adxcheck answered no answer of adx: ${stdout.slice(0, 200)}`;
    return { issues: [{ code: 'NO_ANSWER', message, hint: '' }], lines: [] };
  }
  return { issues: answer.data.issues ?? [], lines: answer.data.result?.rules ?? [] };
}

// The findings of one file, and of an answer against its example.
function verdictFor(
  page: string,
  subject: string,
  own: Checked,
  base: Checked | null,
  checks: readonly string[],
): Verdict {
  const findings = own.errors
    .slice(0, 5)
    .map(error => `${page} ${subject} does not compile: ${error}`);
  for (const issue of own.issues) findings.push(issueFinding(page, subject, issue, base === null));
  if (own.failed !== null) {
    findings.push(`${page} ${subject} does not pass its own tests: ${own.failed}`);
  }
  if (own.points !== null) findings.push(...testFindings(page, subject, own.points, base, checks));
  if (base !== null && own.issues.length === 0) findings.push(...barFindings(page, own, base));
  const shown = own.lines.map(line => {
    const of = base?.lines.find(other => other.rule === line.rule);
    const beside = of === undefined ? '' : ` (example: ${of.status})`;
    return `${line.rule}: ${statusOf(line)}${beside}`;
  });
  return { ok: findings.length === 0, findings, lines: shown };
}

const statusOf = (line: Line) => `${line.status}${line.reason ? ` (${line.reason})` : ''}`;

// The bar of an answer, one property: every rule the example's run meets, or names for the skill,
// the answer's run meets the same way.
function barFindings(page: string, own: Checked, base: Checked) {
  return base.lines
    .filter(line => HELD.has(line.status))
    .flatMap(line => {
      const mine = own.lines.find(other => other.rule === line.rule);
      if (mine?.status === line.status) return [];
      const status = mine === undefined ? 'missing' : statusOf(mine);
      return [
        `${page} its answer's line ${line.rule} is ${status}, where the page's example's is ${line.status}: build what the task asks as the page shows it, so the rule holds`,
      ];
    });
}

// An issue of adxcheck. adxcheck answers INVALID_INPUT at command for a program that answers as no
// tool of adx does.
function issueFinding(
  page: string,
  subject: string,
  issue: z.infer<typeof Issue>,
  example: boolean,
) {
  if (issue.code === 'INVALID_INPUT' && issue.path === 'command') {
    const what = example
      ? 'name the file of proto/ the page shows whole, a tool that answers when called alone, or a test file that runs conformance'
      : 'answer with one file that is a tool of adx';
    return `${page} ${subject} is no tool adxcheck can check (adxcheck: ${issue.message}): ${what}`;
  }
  return `${page} ${subject} does not meet ${issue.message}`;
}

// A test file's run, read from the TAP it prints: each check conformance registers stands in it
// as a subtest that passed, and an answer marks SKIP or TODO only a subtest the example's run marks
// the same way. A match of names: a file can name empty subtests after the checks.
function testFindings(
  page: string,
  subject: string,
  own: TestPoint[],
  base: Checked | null,
  checks: readonly string[],
) {
  const passed = new Set(own.filter(point => point.depth > 0 && point.ok).map(leaf));
  const missing = checks.filter(name => passed.has(name) === false);
  const allowed = new Map((base?.points ?? []).map(point => [leaf(point), point.directive]));
  const marked =
    base === null
      ? []
      : own.filter(
          point => point.directive !== undefined && allowed.get(leaf(point)) !== point.directive,
        );
  return [
    ...marked.map(
      point =>
        `${page} ${subject} marks ${point.name} ${point.directive}, which the example's run does not: let it run`,
    ),
    ...(missing.length === 0
      ? []
      : [
          `${page} ${subject} does not run the test kit's conformance: no passing subtest ${missing.join(', ')}: call conformance over the tool`,
        ]),
  ];
}

const leaf = (point: TestPoint) => point.name.split(' > ').at(-1) ?? '';

const firstFailed = (points: TestPoint[]) =>
  points
    .filter(point => point.ok === false)
    .map(point => point.name)
    .join(', ') || 'the run ended with an error';

const linesOf = (text: string) => text.split('\n').filter(line => line.trim() !== '');

// Whether a path names a regular file below a directory of the repository, by its real path.
function fileBelow(directory: string, path: string) {
  const real = trySync$(() => realpathSync(join(ROOT, path)));
  if (real.error !== null) return false;
  return real.data.startsWith(join(ROOT, directory) + sep) && statSync(real.data).isFile();
}

/**
 * The command line's exit: 0 when the answer passes, 1 when it was judged and fails, and 2 when it
 * was not judged at all, such as a transcript of a run with a tool, or an example that does not
 * pass inside the sandbox.
 */
const EXIT = { passed: 0, failed: 1, refused: 2 } as const;

// The command line: the answer of a transcript, judged in the sandbox, or a refusal.
async function commandLine(
  args: readonly string[],
): Promise<{ verdict: Verdict; exitCode: number }> {
  const refused = (finding: string) => ({
    verdict: { ok: false, findings: [finding], lines: [] },
    exitCode: EXIT.refused,
  });
  const [page = '', example = '', transcript = ''] = args;
  if (args.length !== 3) {
    return refused('the judge takes three arguments: <page> <example> <transcript>, each a path');
  }
  if (page.endsWith('.md') === false || fileBelow('docs', page) === false) {
    return refused(`${page} is no page of this repository: name a .md file below docs/`);
  }
  const lines = readFileSync(join(ROOT, page), 'utf8').split('\n');
  if (lines.includes(`example: "${example}"`) === false || fileBelow('proto', example) === false) {
    return refused(`${page} does not name ${example} as its example: pass the page's own example`);
  }
  const kind = trySync$(() => statSync(transcript));
  if (kind.error !== null || kind.data.isFile() === false) {
    return refused(`${transcript} is no regular file: pass the file the run's output went into`);
  }
  const answer = answerOf(readFileSync(transcript, 'utf8'));
  if ('refused' in answer) return refused(`${transcript} ${answer.refused}`);
  if (process.platform !== 'darwin') {
    return refused(
      `the judge runs a file a model wrote only inside macOS's sandbox, and this is ${process.platform}: it did not run the answer`,
    );
  }
  const tried = probe();
  if (tried.status !== 0) {
    const why = `exit ${tried.status ?? 'none'}: ${tried.stderr.trim()}`;
    return refused(
      `sandbox-exec cannot apply its profile here (${why}): the judge did not run the answer`,
    );
  }
  // An answer is judged only against an example that passes in the same sandbox, and it is not
  // run before that is known. The sandbox opens no socket, so an example that talks to a server,
  // such as the kit's on 127.0.0.1 for a program's mock, does not pass there.
  const base = await checkedOnce(page, example, sandboxed);
  const own = verdictFor(page, `its example ${example}`, base, null, await checksOfKit());
  if (own.ok === false) {
    const first = (own.findings[0] ?? '').replace(`${page} its example ${example} `, '');
    return refused(
      `the example of ${page}, ${example}, does not pass inside the sandbox, which opens no socket, so the answer was not judged: it ${first}`,
    );
  }
  const verdict = await verdictOf(page, example, answer.file, sandboxed);
  return { verdict, exitCode: verdict.ok ? EXIT.passed : EXIT.failed };
}

// The answer of a transcript, read as an allow-list of what a run without tools writes.
function answerOf(text: string): { file: string } | { refused: string } {
  const tell = 'its answer is not judged and not run; tell the person';
  const events: unknown[] = [];
  for (const [index, line] of text.split('\n').entries()) {
    if (line.trim() === '') continue;
    const json = trySync$(() => JSON.parse(line) as unknown);
    if (json.error !== null) return { refused: `holds a line ${index + 1} that is no JSON` };
    events.push(json.data);
  }
  const [first, ...rest] = events;
  const init = InitEvent.safeParse(first);
  if (init.success === false) return { refused: 'does not start with the init event of a run' };
  const { tools, mcp_servers: servers } = init.data;
  if (tools.length > 0 || servers.length > 0) {
    const named = `tools ${JSON.stringify(tools)} and MCP servers ${JSON.stringify(servers)}`;
    return { refused: `comes from a run that started with the ${named}: ${tell}` };
  }
  const replies: string[] = [];
  for (const event of rest) {
    const result = ResultEvent.safeParse(event);
    if (result.success) {
      const denied = result.data.permission_denials ?? [];
      if (denied.length > 0) {
        const times = `${denied.length} ${denied.length === 1 ? 'time' : 'times'}`;
        return { refused: `comes from a run that tried a tool, refused ${times}: ${tell}` };
      }
      replies.push(result.data.result);
      continue;
    }
    if (RateLimitEvent.safeParse(event).success) continue;
    const said = AssistantEvent.safeParse(event);
    if (said.success === false) {
      const shown = JSON.stringify(event).slice(0, 120);
      return { refused: `holds an event a run without tools does not write: ${shown}` };
    }
    const other = said.data.message.content.find(part => SAID.has(part.type) === false);
    if (other !== undefined) {
      return {
        refused: `holds a message part of type ${other.type}, which a run without tools does not write: ${tell}`,
      };
    }
  }
  const [reply] = replies;
  if (replies.length !== 1 || reply === undefined) {
    return { refused: `holds ${replies.length} results, where a run writes one` };
  }
  if (ResultEvent.safeParse(rest.at(-1)).success === false) {
    return { refused: 'does not end with its result' };
  }
  return fileOf(reply);
}

// The forms a reply may take, an allow-list: the file alone, with no fence, or the file in one
// block fenced ts or typescript with nothing around it.
function fileOf(reply: string): { file: string } | { refused: string } {
  const text = reply.trim();
  if (text.includes('```') === false) return { file: `${text}\n` };
  const block = /^```(?:ts|typescript)\n([\s\S]*)\n```$/.exec(text);
  const file = block?.[1];
  if (file === undefined || file.includes('```')) {
    return {
      refused:
        'holds a reply that is not one file, such as text beside its block or two blocks: the fault is the reply, not the page; ask again for the file alone, or in one block fenced ts',
    };
  }
  return { file: `${file}\n` };
}

if (import.meta.main) {
  const { verdict, exitCode } = await commandLine(process.argv.slice(2));
  process.stdout.write(`${JSON.stringify(verdict)}\n`);
  process.exitCode = exitCode;
}

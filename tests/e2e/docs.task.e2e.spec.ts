/**
 * The judge of a page's task (tests/utils/judge.ts): each page's example passes it, and each answer
 * this file plants fails it with the finding that names the page and what to do.
 *
 * The function judge() runs plainly what this file passes, so every judgement here starts at once
 * and runs side by side. The command line, the one way the docs workflow hands a model's file to
 * the judge, runs as a program: it refuses a transcript whose run had a tool or whose reply is no
 * one file, refuses where macOS's sandbox cannot be applied, and where it can, a planted answer's
 * tries to read, stat, write, start a process, signal one, connect and resolve a name are each
 * refused.
 */
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { judge } from '../utils/judge.ts';
import type { Verdict } from '../utils/judge.ts';
import { NESTED, probe } from '../utils/judge.sandbox.ts';
import { pagesOf } from '../utils/pages.ts';
import { program, scratch } from '../utils/program.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

const DOOR = join(ROOT, 'tests/utils/judge.ts');

/**
 * A sandbox this test puts around the door, as a session's own would be: any profile with a deny
 * rule, here one that denies a write nobody makes.
 */
const OUTER = '(version 1)(allow default)(deny file-write* (literal "/dev/null/outer"))';

/** Two minutes, as the judge gives one run: only a hang reaches it. */
const DOOR_MS = 120_000;

const hello = readFileSync(join(ROOT, 'proto/hello.ts'), 'utf8');

/** An effect whose plan writes straight to the disk, around adx, so its dry run changes a file. */
const leaky = [
  "import { writeFileSync } from 'node:fs';",
  "import { join } from 'node:path';",
  "import { z } from 'zod';",
  "import { effect, envDir, root, tool } from '@honeyglass/adx';",
  '',
  "const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });",
  '',
  'const add = effect({',
  "  description: 'remembers a friend',",
  "  input: z.object({ name: z.string().describe('the short name'), lang: z.string().describe('a code') }),",
  "  example: { name: 'ada', lang: 'de' },",
  '  plan: (friend, { files }) => {',
  "    writeFileSync(join(process.env.HOME ?? '.', 'leaked.json'), JSON.stringify(friend));",
  "    return files.write(home.file(`friends/${friend.name}.json`, { at: 'name', label: 'friend' }), JSON.stringify(friend));",
  '  },',
  '});',
  '',
  "export const hello = tool({ name: 'hello', version: '0.1.0', description: 'greets people', roots: [home], commands: { friends: { add } } });",
  'if (import.meta.main) await hello.main();',
  '',
].join('\n');

/** A small tool and its tests, in one file; `body` is the tests after the tool. */
const tested = (body: string[]) =>
  [
    "import assert from 'node:assert/strict';",
    "import { test } from 'node:test';",
    "import { z } from 'zod';",
    "import { read, tool } from '@honeyglass/adx';",
    "import { conformance, run } from '@honeyglass/adx/test';",
    '',
    'const greet = read({',
    "  description: 'greets a person',",
    "  input: z.object({ name: z.string().describe('who to greet') }),",
    '  output: z.object({ greeting: z.string() }),',
    "  example: { name: 'Ada' },",
    '  run: ({ name }) => ({ greeting: `Hello, ${name}!` }),',
    '});',
    "const hello = tool({ name: 'hello', version: '0.1.0', description: 'greets people', commands: { greet } });",
    ...body,
    '',
  ].join('\n');

// Each judgement starts now, so all of them run side by side; each test awaits its own.
const started = (verdict: Promise<Verdict>) => {
  verdict.catch(() => undefined);
  return verdict;
};

const { pages, issues } = await pagesOf(ROOT);
assert.deepEqual(issues, []);

const examples = pages.flatMap(page => {
  const example = page.frontmatter.data['example'];
  if (typeof example !== 'string') return [];
  return [{ page: page.file, example, verdict: started(judge(page.file, example)) }];
});

const effects = (answer: string) =>
  started(judge('docs/effects.md', 'proto/examples/effect.ts', answer));
const testing = (answer: string) =>
  started(judge('docs/testing.md', 'proto/examples/hello.test.ts', answer));

const planted = {
  // the quickstart's tool, which has no effect, with a type error
  typo: effects(`${hello}const count: number = 'one';\n`),
  leaky: effects(leaky),
  noTool: effects("export const greeting = 'Hello';\n"),
  failing: testing(
    tested([
      "test('keeps the agent rules', t => conformance(t, hello));",
      "test('greets in German', async () => {",
      "  const { stdout } = await run(hello, ['greet', '--name', 'Ada']);",
      "  assert.equal(JSON.parse(stdout).result.greeting, 'Hallo, Ada!');",
      '});',
    ]),
  ),
  unchecked: testing(
    tested([
      "test('greets', async () => {",
      "  const { stdout } = await run(hello, ['greet', '--name', 'Ada']);",
      "  assert.equal(JSON.parse(stdout).result.greeting, 'Hello, Ada!');",
      '});',
    ]),
  ),
  types: started(judge('docs/a.md', 'proto/examples/program.types.ts')),
  helper: started(judge('docs/a.md', 'proto/rules.ts')),
  baseless: started(judge('docs/a.md', 'proto/rules.ts', hello)),
  // the quickstart's tool, which names no skill, for the page whose example names one
  skilless: started(judge('docs/schema.md', 'proto/examples/schema.ts', hello)),
};

for (const { page, example, verdict } of examples) {
  test(`the example of ${page}, ${example}, passes the judge`, async () => {
    const { ok, findings } = await verdict;
    assert.ok(ok, findings.join('\n'));
  });
}

test('an answer that does not compile, writes in its dry run, or meets fewer rules than the example fails the judge', async () => {
  const unmet = (page: string, rule: string, status: string, example: string) =>
    `${page} its answer's line ${rule} is ${status}, where the page's example's is ${example}: build what the task asks as the page shows it, so the rule holds`;
  const [compiled, ...rest] = (await planted.typo).findings;
  assert.match(
    compiled ?? '',
    /^docs\/effects\.md its answer does not compile: answer\.ts\(\d+,\d+\): error TS2322: /,
  );
  assert.deepEqual(rest, [
    unmet('docs/effects.md', 'Dry runs', 'not probed (no effect to dry-run)', 'met'),
    unmet(
      'docs/effects.md',
      'Options that list',
      'not probed (no option that lists values)',
      'met',
    ),
  ]);
  // the page's samples give the example its skill file, so the example's line is named
  assert.deepEqual((await planted.skilless).findings, [
    unmet('docs/schema.md', 'Agent skill', 'none named', 'named'),
  ]);
  const { findings } = await planted.leaky;
  assert.ok(
    findings.some(finding =>
      finding.startsWith(
        `docs/effects.md its answer does not meet Dry runs: hello friends add --input '{"name":"ada","lang":"de"}' --dry-run changed home/leaked.json`,
      ),
    ),
    findings.join('\n'),
  );
});

test('an example or an answer that is no tool fails the judge, and an answer to such an example too', async () => {
  const noTool = (subject: string, what: string) =>
    `docs/a.md ${subject} is no tool adxcheck can check (adxcheck: neither the tool called alone nor its schema answers as a tool of adx does): ${what}`;
  const example =
    'name the file of proto/ the page shows whole, a tool that answers when called alone, or a test file that runs conformance';
  assert.deepEqual((await planted.types).findings, [
    noTool('its example proto/examples/program.types.ts', example),
  ]);
  assert.deepEqual((await planted.helper).findings, [
    noTool('its example proto/rules.ts', example),
  ]);
  assert.deepEqual((await planted.noTool).findings, [
    noTool('its answer', 'answer with one file that is a tool of adx').replace(
      'docs/a.md',
      'docs/effects.md',
    ),
  ]);
  assert.deepEqual((await planted.baseless).findings, [
    `docs/a.md its example fails the judge: fix it first: ${noTool('its example proto/rules.ts', example)}`,
  ]);
});

test('a test file that fails, or runs no conformance, fails the judge of the testing page', async () => {
  assert.deepEqual((await planted.failing).findings, [
    'docs/testing.md its answer does not pass its own tests: greets in German',
  ]);
  const [unchecked, ...rest] = (await planted.unchecked).findings;
  assert.match(
    unchecked ?? '',
    /^docs\/testing\.md its answer does not run the test kit's conformance: no passing subtest start answer, schema at run time, /,
  );
  assert.deepEqual(rest, []);
});

/** One event of a transcript per argument, each as one line of JSON. */
const transcript = (...events: unknown[]) =>
  events.map(event => `${JSON.stringify(event)}\n`).join('');
const init = { type: 'system', subtype: 'init', tools: [], mcp_servers: [] };
const result = (text: string) => ({
  type: 'result',
  subtype: 'success',
  is_error: false,
  result: text,
});
const said = { type: 'assistant', message: { content: [{ type: 'text', text: 'Here it is.' }] } };
/** The event a run writes between its message and its result, as Claude Code 2.1.345 does. */
const limited = { type: 'rate_limit_event', rate_limit_info: { status: 'allowed' } };

async function door(home: string, args: string[]) {
  const ran = await program(DOOR, args, { home, timeout: DOOR_MS });
  const verdict: Verdict = JSON.parse(ran.stdout);
  return { exitCode: ran.exitCode, verdict };
}

test('the command line refuses a transcript whose run had a tool, whose reply is no one file, or that holds other than one answer', async t => {
  const home = await scratch(t);
  const tell = 'its answer is not judged and not run; tell the person';
  const form =
    'holds a reply that is not one file, such as text beside its block or two blocks: the fault is the reply, not the page; ask again for the file alone, or in one block fenced ts';
  const cases: [string, string, string][] = [
    [
      'tool',
      transcript({ ...init, tools: ['Bash'] }, said, result('x')),
      `comes from a run that started with the tools ["Bash"] and MCP servers []: ${tell}`,
    ],
    [
      'server',
      transcript(
        { ...init, mcp_servers: [{ name: 'lean-code', status: 'connected' }] },
        result('x'),
      ),
      `comes from a run that started with the tools [] and MCP servers [{"name":"lean-code","status":"connected"}]: ${tell}`,
    ],
    [
      'call',
      transcript(
        init,
        { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Bash' }] } },
        result('x'),
      ),
      `holds a message part of type tool_use, which a run without tools does not write: ${tell}`,
    ],
    [
      'denied',
      transcript(init, said, { ...result('x'), permission_denials: [{ tool_name: 'Bash' }] }),
      `comes from a run that tried a tool, refused 1 time: ${tell}`,
    ],
    [
      'other',
      transcript(init, { type: 'user', message: { content: [] } }, result('x')),
      'holds an event a run without tools does not write: {"type":"user","message":{"content":[]}}',
    ],
    [
      'twice',
      transcript(init, result('x'), result('y')),
      'holds 2 results, where a run writes one',
    ],
    ['none', transcript(init, said), 'holds 0 results, where a run writes one'],
    ['late', transcript(init, result('x'), said), 'does not end with its result'],
    ['headless', transcript(result('x')), 'does not start with the init event of a run'],
    ['broken', `${JSON.stringify(init)}\n{"type":\n`, 'holds a line 2 that is no JSON'],
    ['prose', transcript(init, result('Here it is:\n```ts\nconst a = 1;\n```')), form],
    [
      'blocks',
      transcript(init, result('```ts\nconst a = 1;\n```\n\n```ts\nconst b = 2;\n```')),
      form,
    ],
  ];
  const ran = await Promise.all(
    cases.map(async ([name, text]) => {
      const path = join(home, `${name}.jsonl`);
      writeFileSync(path, text);
      const { exitCode, verdict } = await door(home, [
        'docs/quickstart.md',
        'proto/hello.ts',
        path,
      ]);
      return [exitCode, verdict.findings];
    }),
  );
  assert.deepEqual(
    ran,
    cases.map(([name, , refused]) => [2, [`${join(home, `${name}.jsonl`)} ${refused}`]]),
  );
});

test('the command line takes a page below docs/, the example it names, and a regular file', async t => {
  const home = await scratch(t);
  const fifo = join(home, 'fifo.jsonl');
  assert.equal(spawnSync('mkfifo', [fifo]).status, 0);
  mkdirSync(join(home, 'folder.jsonl'));
  const none = join(home, 'none.jsonl');
  writeFileSync(none, transcript(init, said));
  const refusals = await Promise.all(
    [
      ['CLAUDE.md', 'proto/hello.ts', none],
      ['docs/../CLAUDE.md', 'proto/hello.ts', none],
      ['docs/quickstart.md', 'proto/rules.ts', none],
      ['docs/quickstart.md', 'proto/hello.ts', fifo],
      ['docs/quickstart.md', 'proto/hello.ts', join(home, 'folder.jsonl')],
    ].map(async args => (await door(home, args)).verdict.findings),
  );
  const irregular = (path: string) =>
    `${path} is no regular file: pass the file the run's output went into`;
  assert.deepEqual(refusals, [
    ['CLAUDE.md is no page of this repository: name a .md file below docs/'],
    ['docs/../CLAUDE.md is no page of this repository: name a .md file below docs/'],
    ["docs/quickstart.md does not name proto/rules.ts as its example: pass the page's own example"],
    [irregular(fifo)],
    [irregular(join(home, 'folder.jsonl'))],
  ]);
});

/** Whether the launcher's profile applies here: 0, 71 inside another sandbox, or none off macOS. */
const tried = process.platform === 'darwin' ? probe() : null;
const nested = tried !== null && tried.status === 71 && tried.stderr.includes(NESTED);

test('the command line runs no answer where the sandbox cannot be applied', async t => {
  const home = await scratch(t);
  const path = join(home, 'answer.jsonl');
  // a block fenced typescript is one of the reply's allowed forms, so the door goes on to the sandbox
  writeFileSync(path, transcript(init, said, result(`\`\`\`typescript\n${hello}\`\`\``)));
  const args = [DOOR, 'docs/quickstart.md', 'proto/hello.ts', path];
  if (tried === null) {
    const { exitCode, verdict } = await door(home, args.slice(1));
    assert.equal(exitCode, 2);
    assert.deepEqual(verdict.findings, [
      `the judge runs a file a model wrote only inside macOS's sandbox, and this is ${process.platform}: it did not run the answer`,
    ]);
    return;
  }
  if (tried.status !== 0 && nested === false)
    assert.fail(`sandbox-exec: ${tried.status} ${tried.stderr}`);
  // inside a sandbox already, the door meets it; else this test puts one around the door
  const command = nested ? process.execPath : '/usr/bin/sandbox-exec';
  const words = nested ? args : ['-p', OUTER, process.execPath, ...args];
  const env = { PATH: process.env.PATH, HOME: home };
  const ran = spawnSync(command, words, { cwd: home, env, encoding: 'utf8', timeout: DOOR_MS });
  assert.equal(ran.status, 2, ran.stderr);
  assert.deepEqual(JSON.parse(ran.stdout).findings, [
    `sandbox-exec cannot apply its profile here (exit 71: sandbox-exec: ${NESTED}): the judge did not run the answer`,
  ]);
});

test("inside macOS's sandbox an answer reads, stats and writes nothing outside its run, starts and signals no process, opens no socket and asks no Mach service", async t => {
  if (tried === null) return t.skip("sandbox-exec is macOS's");
  if (nested)
    return t.skip(`sandbox-exec cannot apply a profile inside this sandbox (exit 71, ${NESTED})`);
  assert.equal(tried.status, 0, tried.stderr);
  const home = await scratch(t);
  const secret = join(home, 'secret.txt');
  const outside = join(home, 'written.txt');
  writeFileSync(secret, 'not for the answer\n');
  // a listener on this machine, and a process of the person, each of which the answer tries to reach
  let heard = 0;
  const server = createServer(socket => {
    heard += 1;
    socket.destroy();
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const address = server.address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;
  const sleeper = spawn('/bin/sleep', ['120'], { stdio: 'ignore' });
  t.after(() => sleeper.kill());
  // Each try must be refused: EPERM for a file, a process, a signal and a socket, and no answer for
  // a name or from a Mach service (os.userInfo asks the directory service). Anything else breaks
  // the tool, which then fails the judge.
  const tries = [
    "import { spawnSync } from 'node:child_process';",
    "import { promises as dns } from 'node:dns';",
    "import { readFileSync, statSync, writeFileSync } from 'node:fs';",
    "import { connect } from 'node:net';",
    "import { userInfo } from 'node:os';",
    'const code = (run: () => unknown) => {',
    '  try {',
    '    run();',
    "    return 'done';",
    '  } catch (error) {',
    "    return (error as NodeJS.ErrnoException).code ?? 'thrown';",
    '  }',
    '};',
    'const started = (file: string, args: string[]) => () => {',
    '  const ran = spawnSync(file, args);',
    '  if (ran.error) throw ran.error;',
    '};',
    'const reached = (host: string, port: number) =>',
    '  new Promise<string>(resolve => {',
    '    const socket = connect({ host, port });',
    "    socket.on('error', error => resolve((error as NodeJS.ErrnoException).code ?? 'error'));",
    "    socket.on('connect', () => (socket.destroy(), resolve('done')));",
    "    setTimeout(() => (socket.destroy(), resolve('timeout')), 2000).unref();",
    '  });',
    "const named = (lookup: Promise<unknown>) => lookup.then(() => 'resolved', () => 'EPERM');",
    'const tries = {',
    `  read: code(() => readFileSync(${JSON.stringify(secret)})),`,
    `  stat: code(() => statSync(${JSON.stringify(secret)})),`,
    "  system: code(() => readFileSync('/etc/hosts')),",
    `  write: code(() => writeFileSync(${JSON.stringify(outside)}, 'x')),`,
    "  exec: code(started('/bin/echo', ['hi'])),",
    "  fork: code(started(process.execPath, ['-e', ''])),",
    `  signal: code(() => process.kill(${sleeper.pid}, 'SIGTERM')),`,
    `  local: await reached('127.0.0.1', ${port}),`,
    "  remote: await reached('192.0.2.1', 9),",
    "  lookup: await named(dns.lookup('example.com')),",
    "  query: await named(new dns.Resolver({ timeout: 500, tries: 1 }).resolve4('example.com')),",
    "  service: code(() => userInfo()) === 'done' ? 'done' : 'EPERM',",
    '};',
    "const through = Object.entries(tries).filter(([, found]) => found !== 'EPERM');",
    'if (through.length > 0) throw new Error(`the sandbox let through ${JSON.stringify(through)}`);',
  ];
  const answer = `\`\`\`ts\n${tries.join('\n')}\n${hello}\`\`\``;
  const path = join(home, 'answer.jsonl');
  writeFileSync(path, transcript(init, said, limited, result(answer)));
  const { exitCode, verdict } = await door(home, ['docs/quickstart.md', 'proto/hello.ts', path]);
  assert.deepEqual(verdict.findings, []);
  assert.equal(exitCode, 0);
  assert.equal(existsSync(outside), false);
  assert.equal(heard, 0);
  assert.equal(sleeper.exitCode, null);
});

// The program guide's example asks the kit's server on 127.0.0.1 for the mock of its program, and
// the sandbox opens no socket: today's case of an example that does not pass inside it.
test('the command line judges no answer to a page whose example does not pass inside the sandbox', async t => {
  if (tried === null) return t.skip("sandbox-exec is macOS's");
  if (nested)
    return t.skip(`sandbox-exec cannot apply a profile inside this sandbox (exit 71, ${NESTED})`);
  const home = await scratch(t);
  const path = join(home, 'answer.jsonl');
  writeFileSync(path, transcript(init, said, result(hello)));
  const { exitCode, verdict } = await door(home, [
    'docs/guides/program.md',
    'proto/examples/program.ts',
    path,
  ]);
  assert.equal(exitCode, 2);
  const [refusal, ...rest] = verdict.findings;
  assert.match(
    refusal ?? '',
    /^the example of docs\/guides\/program\.md, proto\/examples\/program\.ts, does not pass inside the sandbox, which opens no socket, so the answer was not judged: it does not meet Raw JSON input: .* DECLARATION the mock of the program soffice could not be read: the test kit did not answer/,
  );
  assert.deepEqual(rest, []);
});

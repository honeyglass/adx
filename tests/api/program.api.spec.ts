// A tool declares a program it runs, and the test kit stands in for it. The program is the
// repository's own stand-in script; no test starts LibreOffice.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { inspect } from 'node:util';
import { z } from 'zod';
import { $try, trySync$ } from '@honeyglass/utils/ts';
import {
  code,
  cwd,
  effect,
  envDir,
  issueAnswer,
  outFile,
  program,
  Refused,
  root,
  runDir,
  tool,
  Written,
} from '@honeyglass/adx';
import type { Program } from '@honeyglass/adx';
import { exit, mock, run } from '@honeyglass/adx/test';
import type { RunOptions } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const STAND_IN = fileURLToPath(new URL('../fixtures/programs/stand-in.sh', import.meta.url));
const SEED = fileURLToPath(new URL('../fixtures/seed', import.meta.url));
const CONVERTING = fileURLToPath(new URL('../fixtures/converting.program.ts', import.meta.url));
const TEMP = realpathSync(tmpdir());

// A directory of the test file, for what a program writes outside its run and for a file that
// starts no program.
const OUTSIDE = mkdtempSync(join(TEMP, 'adx-test-'));
after(() => rmSync(OUTSIDE, { recursive: true, force: true }));
const GARBAGE = join(OUTSIDE, 'garbage');
// a file the user may run, whose interpreter is not there, so the system fails to start it
writeFileSync(GARBAGE, '#!/no/such/interpreter\n', { mode: 0o755 });

const missing = code('NO_CONVERTER', 'ask', 'Ask the person to install the converter');
const failed = code('CONVERSION_FAILED', 'ask', 'Tell the person what the converter said');
const timeout = code('CONVERTER_SLOW', 'retry', 'Call again');
const codes = { missing, failed, timeout };

const converter = program('converter', {
  label: 'The converter',
  paths: ['/no/such/converter', STAND_IN],
  timeout: 5_000,
  bytes: 100,
  codes,
});
const absent = program('absent', {
  label: 'Absent',
  paths: ['/no/such/program', '/no/such/other'],
  timeout: 5_000,
  bytes: 100,
  codes,
});
const slow = program('slow', {
  label: 'Slow',
  paths: [STAND_IN],
  timeout: 1_000,
  bytes: 100,
  codes,
});
const broken = program('broken', {
  label: 'Broken',
  paths: [GARBAGE],
  timeout: 5_000,
  bytes: 100,
  codes,
});
const unlisted = program('unlisted', {
  label: 'Unlisted',
  paths: [STAND_IN],
  timeout: 5_000,
  bytes: 100,
  codes,
});
const all = [converter, absent, slow, broken];

const here = root('here', cwd, { description: 'takes the copies' });
const assets = root('assets', SEED, { description: 'holds what the tool ships', readOnly: true });
const files = root('files', envDir('KIT_FILES', '~/kit-files'), {
  description: 'x',
  readOnly: true,
});

// What the one command runs, set by each test: tests of one file run one after another.
let work: () => Promise<Uint8Array> = async () => new Uint8Array();

const go = effect({
  description: 'writes what the run of a test answers',
  input: z.object({ out: outFile(here, { label: 'copy' }) }),
  example: { out: 'a.txt' },
  plan: {
    output: Written,
    run: async ({ out }, { files: staged }) => staged.write(out, await work()),
  },
});

const kit = tool({
  name: 'kit',
  version: '0.1.0',
  description: 'runs programs',
  roots: [here, assets, files],
  programs: all,
  commands: { go },
});

const Result = z.object({ file: z.string(), bytes: z.number(), replaces: z.boolean() });
const bytes = (text: string) => new TextEncoder().encode(text);
const text = (data: Uint8Array) => new TextDecoder().decode(data);

/** One call of `kit go` with the work of a test; every program of the kit really runs. */
async function answer(job: () => Promise<Uint8Array>, options: RunOptions = { programs: all }) {
  work = job;
  const ran = await run(kit, ['go', '--out', 'a.txt'], options);
  return answerIn(ran.stdout, Result);
}

/** The first issue of a refused call, with the action and the state of its answer. */
async function refusal(job: () => Promise<Uint8Array>, options?: RunOptions) {
  const { action, state, issues = [] } = await answer(job, options);
  const [first] = issues;
  assert.ok(first !== undefined, 'the call was not refused');
  return { action, state, ...first };
}

/** A run with every part, of which a test names what it changes. */
const base = { at: 'out', args: [], inputs: {}, target: 'out.txt', env: {} } as const;

/** `run` as a tool without types calls it, for what the types refuse and the run must too. */
const loosely = (of: Program, options: unknown) =>
  Reflect.apply(of.run as (options: unknown) => Promise<Uint8Array>, of, [options]);

const alive = (pid: number) => trySync$(() => process.kill(pid, 0)).error === null;

test('a run writes its files, starts the program and answers the file it left, on a dry run too', async () => {
  const copy = () =>
    converter.run({
      ...base,
      args: ['copy', 'in.txt', 'out.txt'],
      inputs: { 'in.txt': bytes('CV') },
    });
  assert.deepEqual((await answer(copy)).result, { file: 'a.txt', bytes: 2, replaces: false });
  work = copy;
  const dry = await run(kit, ['go', '--out', 'a.txt', '--dry-run'], { programs: all });
  const planned = answerIn(dry.stdout, Result);
  assert.deepEqual([planned.code, planned.result?.bytes], ['PLANNED', 2]);
});

test('the program is looked for at its paths, in order, and nowhere else', async () => {
  // PATH of the call holds the directory of the stand-in, which `absent` does not name
  const env = { PATH: dirname(STAND_IN) };
  const refused = await refusal(() => absent.run(base), { programs: all, env });
  assert.deepEqual(
    [refused.action, refused.code, refused.path, refused.state],
    ['ask', 'NO_CONVERTER', 'out', 'Nothing was changed.'],
  );
  assert.equal(
    refused.message,
    'Absent is not installed: no program lies at /no/such/program, /no/such/other',
  );
});

test('only the variables of env reach the program, and a place in a value is its path', async () => {
  const [where, vars] = [join(OUTSIDE, 'where'), join(OUTSIDE, 'vars')];
  // the program says its directory in a file outside: `target` holds no more than its 100 bytes,
  // and the path of a temp directory may be longer
  await answer(() =>
    converter.run({
      ...base,
      args: ['where', where, vars],
      inputs: { 'out.txt': bytes('x') },
      env: { ONLY: 'one', WORK: [runDir()], FILE: ['x=', runDir('a/b.txt')] },
    }),
  );
  const directory = readFileSync(where, 'utf8').trim();
  assert.match(directory, new RegExp(`^${TEMP}/adx-run-[A-Za-z0-9]+$`));
  assert.equal(existsSync(directory), false);
  const given = Object.fromEntries(
    [...readFileSync(vars, 'utf8').matchAll(/^(\w+)=(.*)$/gm)].map(([, name, value]) => [
      name,
      value,
    ]),
  );
  // the shell exports its own PWD and no more, bash its SHLVL and _ too; nothing of the process
  // of the test is there
  const { PWD, SHLVL, _, ...own } = given;
  assert.deepEqual(own, { ONLY: 'one', WORK: directory, FILE: `x=${directory}/a/b.txt` });
});

test('what runDir answers gives no path, and a refusal a handler catches holds none', async () => {
  const place = runDir('profile');
  const facts = () => [
    String(place),
    JSON.stringify(place),
    inspect(place, { showHidden: true, depth: 9 }),
    Reflect.ownKeys(place).length,
    Object.isFrozen(place),
  ];
  const before = facts();
  let caught: unknown;
  const refused = await refusal(async () => {
    const tried = await $try(() =>
      converter.run({ ...base, args: ['blame', 'cv.docx', ['x=', place, ':', runDir()]] }),
    );
    caught = tried.error;
    throw tried.error ?? new Error('the run did not fail');
  });
  assert.deepEqual(before, ['[object Object]', '{}', 'Place {}', 0, true]);
  assert.deepEqual(facts(), before);
  assert.match(
    refused.message,
    /^The converter ended with exit code 1 after \d+\.\d seconds and said 'cv\.docx is broken, in \.'$/,
  );
  // everything a handler can read of the refusal: its text, its issues and its causes
  assert.ok(caught instanceof Refused);
  const readable = [
    inspect(caught, { showHidden: true, depth: 9 }),
    JSON.stringify(caught.issues.map(issue => issueAnswer(issue))),
  ].join('\n');
  assert.equal(readable.includes('adx-run-'), false);
  assert.equal(readable.includes(TEMP), false);
});

test('a program the system does not start is the code failed, its cause without a path', async () => {
  let caught: unknown;
  const refused = await refusal(async () => {
    const tried = await $try(() =>
      broken.run({ ...base, args: [[runDir('profile')]], inputs: { 'in.txt': bytes('x') } }),
    );
    caught = tried.error;
    throw tried.error ?? new Error('the run did not fail');
  });
  assert.deepEqual([refused.code, refused.path], ['CONVERSION_FAILED', 'out']);
  assert.equal(refused.message, 'Broken did not start: spawn failed with ENOENT');
  const readable = inspect(caught, { showHidden: true, depth: 9 });
  assert.equal(readable.includes('adx-run-'), false);
  assert.match(readable, /code: 'ENOENT'/);
});

test('a place that is none inside the directory of the run is a bug, and nothing starts', async () => {
  const mark = join(OUTSIDE, 'mark');
  const hang = { ...base, args: ['hang', mark] };
  for (const path of ['../x', '/etc', 'a/../b', 'a//b', 'a/', '.'] as string[]) {
    const cases = [
      () => converter.run({ ...hang, args: ['hang', mark, [runDir(path)]] }),
      () => converter.run({ ...hang, env: { WORK: [runDir(path)] } }),
      () => converter.run({ ...hang, target: path }),
      () => converter.run({ ...hang, inputs: { [path]: bytes('x') } }),
    ];
    for (const job of cases) {
      const refused = await refusal(job);
      assert.deepEqual(
        [refused.action, refused.code, refused.path],
        ['bug', 'DECLARATION', undefined],
      );
      assert.ok(refused.message.startsWith(`a run of converter names '${path}', no place inside`));
    }
  }
  // the directory itself is runDir() alone: a place of an empty text is none
  const empty = await refusal(() => converter.run({ ...hang, args: [[runDir('' as string)]] }));
  assert.match(empty.message, /^a run of converter names a place of an empty text in argument 1/);
  // no place of inputs lies below another, and the order of the keys changes nothing
  for (const inputs of [
    { a: bytes('x'), 'a/b': bytes('x') },
    { 'a/b': bytes('x'), a: bytes('x') },
  ]) {
    const below = await refusal(() => converter.run({ ...hang, inputs }));
    assert.deepEqual([below.action, below.code], ['bug', 'DECLARATION']);
    assert.equal(
      below.message,
      "a run of converter puts 'a/b' below 'a': no place of inputs or of a mock lies below another",
    );
  }
  assert.equal(existsSync(mark), false);
});

test('a run links in a directory of a root that only reads, and of no other', async () => {
  const linked = await answer(() =>
    converter.run({
      ...base,
      args: ['copy', 'seed/friends/ada.json', 'out.txt'],
      inputs: { seed: assets.dir('.') },
    }),
  );
  assert.equal(linked.result?.bytes, 18);
  const writable = await refusal(() =>
    loosely(converter, { ...base, inputs: { f: here.dir('x') } }),
  );
  assert.equal(
    writable.message,
    "a run of converter links in a directory at 'f' of a root that takes writes",
  );
  const neither = await refusal(() => loosely(converter, { ...base, inputs: { f: 'a text' } }));
  assert.equal(
    neither.message,
    "a run of converter puts at 'f' neither bytes nor a directory of dir()",
  );
  // a directory the tool ships and lacks is a bug of the install, at its root
  const shipped = await refusal(() =>
    converter.run({ ...base, inputs: { f: assets.dir('nope') } }),
  );
  assert.deepEqual(
    [shipped.action, shipped.code, shipped.path],
    ['bug', 'FILE_NOT_FOUND', 'assets'],
  );
  const lacking = await refusal(() => converter.run({ ...base, inputs: { f: files.dir('nope') } }));
  assert.deepEqual([lacking.code, lacking.path], ['FILE_NOT_FOUND', 'files']);
  const file = await refusal(() =>
    converter.run({ ...base, inputs: { f: assets.dir('friends/ada.json') } }),
  );
  assert.deepEqual([file.code, file.path], ['NOT_A_DIRECTORY', 'assets']);
});

test('a directory beside the program is relative to where the program really lies', async () => {
  const beside = await answer(() =>
    converter.run({
      ...base,
      args: ['copy', 'own/friends/ada.json', 'out.txt'],
      inputs: { own: converter.dir('../seed') },
    }),
  );
  assert.equal(beside.result?.bytes, 18);
  const none = await refusal(() =>
    converter.run({ ...base, inputs: { own: converter.dir('../no') } }),
  );
  assert.deepEqual([none.code, none.path], ['CONVERSION_FAILED', 'out']);
  assert.equal(none.message, "The converter has no directory '../no' beside its program");
  const fixed = await refusal(() =>
    converter.run({ ...base, inputs: { own: converter.dir('/etc' as string) } }),
  );
  assert.equal(fixed.message, "converter.dir() names '/etc', no relative path beside the program");
  // the directory of a program that is not installed is as missing as the program
  const gone = await refusal(() =>
    converter.run({ ...base, inputs: { own: absent.dir('share') } }),
  );
  assert.equal(gone.code, 'NO_CONVERTER');
});

test('a failed run says how the program ended and what it wrote, stderr first', async () => {
  const of = async (args: string[], inputs = {}) =>
    (await refusal(() => converter.run({ ...base, args, inputs }))).message;
  const after = String.raw`after \d+\.\d seconds`;
  const cases: [string[], Record<string, Uint8Array>, string][] = [
    [
      ['say', 'plain', 'wrong', '3'],
      {},
      String.raw`ended with exit code 3 ${after} and said \$'wrong\\012plain'`,
    ],
    [['say', '', '', '3'], {}, `ended with exit code 3 ${after} and said nothing`],
    [['die'], {}, `was ended by SIGTERM ${after} and said nothing`],
    [
      ['say', 'done', '', '0'],
      {},
      `ended with exit code 0 ${after} and left no file out.txt and said 'done'`,
    ],
    [
      ['copy', 'in.txt', 'out.txt'],
      { 'in.txt': bytes('x'.repeat(101)) },
      `ended with exit code 0 ${after} and left a file out.txt of more than 100 bytes and said nothing`,
    ],
    // `out.txt` is not there, and a link the program left is no file adx reads
    [['links'], {}, `ended with exit code 0 ${after} and left no file out.txt and said nothing`],
  ];
  for (const [args, inputs, said] of cases) {
    assert.match(await of(args, inputs), new RegExp(`^The converter ${said}$`), args.join(' '));
  }
  // exactly at the limit, the file is read
  const exact = { 'in.txt': bytes('x'.repeat(100)) };
  const read = await answer(() =>
    converter.run({ ...base, args: ['copy', 'in.txt', 'out.txt'], inputs: exact }),
  );
  assert.equal(read.result?.bytes, 100);
});

test('a run past its timeout is stopped with every child in its group, and is the code timeout', async () => {
  const mark = join(OUTSIDE, 'late');
  const late = await refusal(() => slow.run({ ...base, args: ['hang', mark] }));
  const [directory = '', leader, child] = readFileSync(mark, 'utf8').trim().split(' ');
  assert.deepEqual([late.action, late.code, late.path], ['retry', 'CONVERTER_SLOW', 'out']);
  assert.equal(
    late.message,
    `Slow did not end within 1000 milliseconds and was stopped and said '${leader} ${child}'`,
  );
  assert.equal(existsSync(directory), false);
  for (let tries = 0; tries < 300 && (alive(Number(leader)) || alive(Number(child))); tries += 1) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  assert.deepEqual([alive(Number(leader)), alive(Number(child))], [false, false]);
});

test('each text of env is struck out of what the program said, and a place reads as its name', async () => {
  const said = await refusal(() =>
    converter.run({
      ...base,
      args: ['say', 'token-17 again', ['at ', runDir('cv.docx'), ' with token-17'], '1'],
      env: { TOKEN: 'token-17', WORK: [runDir()], BOTH: ['in=', runDir('in')] },
    }),
  );
  assert.match(said.message, / and said \$'at cv\.docx with \*\*\*\\012\*\*\* again'$/);
  // a short text value garbles the text, which is why a place is passed as a part
  const garbled = await refusal(() =>
    converter.run({ ...base, args: ['say', '', 'cv.docx is broken', '1'], env: { WORK: '.' } }),
  );
  assert.match(garbled.message, / and said 'cv\*\*\*docx is broken'$/);
});

test('a run names a field of the command, a program of the tool, and every part', async () => {
  const messageOf = async (job: () => Promise<Uint8Array>) => {
    const refused = await refusal(job);
    assert.deepEqual([refused.action, refused.code], ['bug', 'DECLARATION']);
    return refused.message;
  };
  assert.equal(
    await messageOf(() => converter.run({ ...base, at: 'nope' })),
    'a run of converter stands at the field nope, which is no field of the command',
  );
  assert.equal(
    await messageOf(() => unlisted.run(base)),
    'a run goes to the program unlisted, and kit does not list it',
  );
  const { env: _env, ...withoutEnv } = base;
  assert.equal(
    await messageOf(() => loosely(converter, withoutEnv)),
    'a run of converter has no env, an object',
  );
  // a run that names its file with output, no option of run, is refused as a run without target
  const { target, ...withoutTarget } = base;
  for (const options of [withoutTarget, { ...withoutTarget, output: target }]) {
    assert.equal(
      await messageOf(() => loosely(converter, options)),
      'a run of converter has no target, the file it reads back',
    );
  }
  const { at: _at, ...withoutAt } = base;
  assert.match(
    await messageOf(() => loosely(converter, withoutAt)),
    /^a run of converter stands at/,
  );
  assert.match(
    await messageOf(() => converter.run({ ...base, env: { 'A B': 'x' } })),
    /^the variable "A B" is no name of letters, digits and _/,
  );
  assert.match(
    await messageOf(() => converter.run({ ...base, args: ['a\0b'] })),
    /^a run of converter has argument 1 that is neither a text nor a list .* or holds a NUL$/,
  );
  assert.match(
    await messageOf(() => loosely(converter, { ...base, args: [runDir()] })),
    /^a run of converter has argument 1 that is neither a text nor a list/,
  );
});

test('a declaration that lacks a part or has one without its form is refused at every start', async () => {
  const declare = program as (name: string, given: unknown) => Program;
  const whole = { label: 'X', paths: [STAND_IN], timeout: 1, bytes: 1, codes };
  const wrong = tool({
    name: 'wrong',
    version: '0.1.0',
    description: 'x',
    programs: [
      declare('bad name', whole),
      declare('empty', {}),
      declare('named', { ...whole, label: '', paths: ['soffice', 'bin/soffice', STAND_IN] }),
      declare('limits', {
        ...whole,
        timeout: 0,
        bytes: 1.5,
        codes: { ...codes, missing: { at: () => undefined } },
      }),
      declare('listed', { ...whole, codes: [] }),
      {} as Program,
    ],
    commands: {},
  });
  const { issues = [] } = answerIn((await run(wrong, ['schema'])).stdout, z.unknown());
  assert.deepEqual(
    issues.map(issue => [issue.code, issue.message]),
    [
      'the program "bad name" is no name of letters, digits and -, not first',
      'empty has no label, the words a message names it by',
      'empty has no paths, the places adx looks for the program at',
      'empty has timeout a undefined, no whole number from 1 on',
      'empty has bytes a undefined, no whole number from 1 on',
      'empty has a codes.missing that is no code made by code()',
      'empty has a codes.failed that is no code made by code()',
      'empty has a codes.timeout that is no code made by code()',
      'named has no label, the words a message names it by',
      'named has the path "soffice", no absolute path',
      'named has the path "bin/soffice", no absolute path',
      'limits has timeout 0, no whole number from 1 on',
      'limits has bytes 1.5, no whole number from 1 on',
      'limits has a codes.missing that is no code made by code()',
      'listed has a codes.missing that is no code made by code()',
      'listed has a codes.failed that is no code made by code()',
      'listed has a codes.timeout that is no code made by code()',
      'a program of the tool was not made by program()',
    ].map(message => ['DECLARATION', message]),
  );
});

test('schema lists each program with its words, its paths and its limits', async () => {
  const Programs = z.object({ programs: z.array(z.unknown()) });
  const { result } = answerIn((await run(kit, ['schema'])).stdout, Programs);
  assert.deepEqual(result?.programs[0], {
    program: 'converter',
    label: 'The converter',
    paths: ['/no/such/converter', STAND_IN],
    timeout: 5_000,
    bytes: 100,
  });
  assert.equal(result?.programs.length, 4);
});

test('under the kit a program runs only as its mock, unless the test names it', async () => {
  const copy = () =>
    converter.run({
      ...base,
      args: ['copy', 'in.txt', 'out.txt'],
      inputs: { 'in.txt': bytes('CV') },
    });
  const closed = await refusal(copy, {});
  assert.deepEqual([closed.action, closed.code], ['bug', 'DECLARATION']);
  assert.equal(
    closed.message,
    'the program converter has no mock in this test, and the test kit runs only its mocks: add a mock of converter to the samples',
  );
  // a mock of another program opens none, and naming another opens none
  const other = await refusal(copy, { mocks: [mock(absent, 'missing')], programs: [slow] });
  assert.equal(other.code, 'DECLARATION');
  const mocked = await answer(copy, { mocks: [mock(converter, { 'out.txt': bytes('a PDF') })] });
  assert.equal(mocked.result?.bytes, 5);
});

test('invoke reads only env, seed and mocks of its samples: a working directory or a program beside them is not read', async () => {
  work = () =>
    converter.run({
      ...base,
      args: ['copy', 'in.txt', 'out.txt'],
      inputs: { 'in.txt': bytes('CV') },
    });
  const directory = join(OUTSIDE, 'invoked');
  mkdirSync(directory);
  // the options of run() in a variable, which the samples of invoke take as a type
  const beside: RunOptions = { cwd: directory, programs: all };
  const invoked = await go.invoke({ out: 'a.txt' }, beside);
  assert.deepEqual(
    [invoked.action, invoked.issues.map(issue => [issue.code, issue.message])],
    [
      'bug',
      [
        [
          'DECLARATION',
          'the program converter has no mock in this test, and the test kit runs only its mocks: add a mock of converter to the samples',
        ],
      ],
    ],
  );
  assert.equal(existsSync(join(directory, 'a.txt')), false);
  // with a mock the call writes: into its scratch working directory, from what the mock left
  const mocked: RunOptions = { ...beside, mocks: [mock(converter, { 'out.txt': bytes('a PDF') })] };
  const written = await go.invoke({ out: 'a.txt' }, mocked);
  // the mock left 5 bytes, where the real program would have copied the 2 bytes of CV
  assert.deepEqual(
    [written.code, written.result],
    ['APPLIED', { file: 'a.txt', bytes: 5, replaces: false }],
  );
  assert.equal(existsSync(join(directory, 'a.txt')), false);
});

test('a mock plays the program: the files it leaves, and the three ways a run fails', async () => {
  const played = async (stands: Parameters<typeof mock>[1], of: Program = converter) => {
    const { code: raised, message } = await refusal(() => of.run(base), {
      mocks: [mock(of, stands as never)],
    });
    return [raised, message];
  };
  assert.deepEqual(await played(exit(3, 'no filter')), [
    'CONVERSION_FAILED',
    "The converter ended with exit code 3 after 0.0 seconds and said 'no filter'",
  ]);
  assert.deepEqual(await played({}), [
    'CONVERSION_FAILED',
    'The converter ended with exit code 0 after 0.0 seconds and left no file out.txt and said nothing',
  ]);
  assert.deepEqual(await played({ 'out.txt': bytes('x'.repeat(101)) }), [
    'CONVERSION_FAILED',
    'The converter ended with exit code 0 after 0.0 seconds and left a file out.txt of more than 100 bytes and said nothing',
  ]);
  assert.deepEqual(await played('missing', absent), [
    'NO_CONVERTER',
    'Absent is not installed: no program lies at /no/such/program, /no/such/other',
  ]);
  assert.deepEqual(await played('timeout'), [
    'CONVERTER_SLOW',
    'The converter did not end within 5000 milliseconds and was stopped and said nothing',
  ]);
  // a mock that stands for nothing a mock may is a bug of the test, an exit code that is none too
  for (const stands of [5 as never, exit(1.5), exit(256), exit(-1)]) {
    assert.deepEqual(await played(stands), [
      'DECLARATION',
      "the mock of the program converter is neither files as bytes, an exit() of a whole number from 0 to 255, 'missing' nor 'timeout'",
    ]);
  }
  assert.match((await played(exit(255)))[1] ?? '', /^The converter ended with exit code 255 /);
});

test('with a mock adx still writes inputs, and a directory beside the program is an empty one', async t => {
  // a file a broken check wrote into the seed of the repository does not stay for the next run
  t.after(() => rmSync(join(SEED, 'own.txt'), { force: true }));
  const pdf = mock(absent, { 'out.txt': bytes('a PDF') });
  // the program is installed nowhere, and its mock stands for its directory too
  const made = await answer(
    () => absent.run({ ...base, inputs: { own: absent.dir('share'), 'in.txt': bytes('x') } }),
    { mocks: [pdf] },
  );
  assert.equal(made.result?.bytes, 5);
  // wrong inputs fail under a mock as it would for real
  const outside = await refusal(
    () => absent.run({ ...base, inputs: { ['../x' as string]: bytes('x') } }),
    { mocks: [pdf] },
  );
  assert.match(outside.message, /^a run of absent names '\.\.\/x', no place inside/);
  // and a mock writes nothing through a directory the run links in
  const through = await refusal(
    () => converter.run({ ...base, inputs: { seed: assets.dir('.') } }),
    {
      mocks: [mock(converter, { 'seed/own.txt': bytes('x') })],
    },
  );
  assert.equal(
    through.message,
    "the mock of the program converter leaves a file where 'seed/own.txt' lies below 'seed': no place of inputs or of a mock lies below another",
  );
  assert.equal(existsSync(join(SEED, 'own.txt')), false);
  // a file of a mock at a directory of inputs says that, for a linked directory and for an empty one
  for (const [of, inputs] of [
    [converter, { seed: assets.dir('.') }],
    [absent, { seed: absent.dir('share') }],
  ] as const) {
    const at = await refusal(() => of.run({ ...base, inputs }), {
      mocks: [mock(of, { seed: bytes('x') })],
    });
    assert.match(
      at.message,
      /^the mock of the program \w+ leaves a file that lies at the directory 'seed' of inputs: a mock writes no file where the run has a directory$/,
    );
  }
  // a place of a mock that is none is a mistake of the mock, and the message says so
  const left = await refusal(() => converter.run(base), {
    mocks: [mock(converter, { ['../x' as string]: bytes('x') })],
  });
  assert.deepEqual([left.action, left.code], ['bug', 'DECLARATION']);
  assert.match(
    left.message,
    /^the mock of the program converter leaves a file at '\.\.\/x', no place inside the directory of the run/,
  );
});

test('the tool as a program runs the real program, and refuses a temp directory it cannot write as it is', () => {
  const directory = join(OUTSIDE, 'work');
  const odd = join(OUTSIDE, 'a temp');
  mkdirSync(directory);
  mkdirSync(odd);
  const call = (TMPDIR: string) =>
    spawnSync(process.execPath, [CONVERTING, 'convert', '--out', 'copy.txt'], {
      cwd: directory,
      env: { PATH: process.env.PATH, TMPDIR },
      encoding: 'utf8',
    });
  const refused = call(odd);
  const answered = answerIn(refused.stdout, z.unknown());
  const [issue] = answered.issues;
  assert.deepEqual([refused.status, answered.action], [1, 'ask']);
  assert.deepEqual([issue?.code, issue?.path], ['SYSTEM_REFUSED', 'out']);
  assert.match(
    issue?.message ?? '',
    /^The converter cannot run: the temp directory .* set TMPDIR to a directory/,
  );
  assert.equal(existsSync(join(directory, 'copy.txt')), false);
  const ran = call(TEMP);
  assert.equal(ran.status, 0, ran.stdout);
  assert.equal(readFileSync(join(directory, 'copy.txt'), 'utf8'), 'a text');
});

// One run of a program at the port, in a fresh directory, as node/ gives it. The program is the
// repository's own stand-in script; no test starts a program of the system beyond /bin/sh and the
// three it names by path.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { trySync$ } from '@honeyglass/utils/ts';
import { programs } from '@honeyglass/adx/node';

const STAND_IN = fileURLToPath(new URL('../fixtures/programs/stand-in.sh', import.meta.url));
const RUNNING = fileURLToPath(new URL('../fixtures/running.program.ts', import.meta.url));
const CAUGHT = fileURLToPath(new URL('../fixtures/caught.program.ts', import.meta.url));
const LEAVING = fileURLToPath(new URL('../fixtures/leaving.program.ts', import.meta.url));
const LISTENING = fileURLToPath(new URL('../fixtures/listening.program.ts', import.meta.url));
const TEMP = realpathSync(tmpdir());

type Call = Parameters<typeof programs.run>[0];

const text = (bytes: string) => new TextEncoder().encode(bytes);

const call = (args: Call['args'], more: Partial<Call> = {}): Call => ({
  args,
  inputs: [],
  output: 'out.txt',
  limit: 1_000,
  env: {},
  ms: 10_000,
  keep: 10_000,
  play: { file: STAND_IN },
  ...more,
});

// Signal 0 reaches a process that is there, and sends nothing.
const alive = (pid: number) => trySync$(() => process.kill(pid, 0)).error === null;

const scratch = (t: TestContext) => {
  const directory = mkdtempSync(join(TEMP, 'adx-test-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
};

async function until(holds: () => boolean) {
  for (let tries = 0; tries < 500 && holds() === false; tries += 1) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  assert.ok(holds(), 'the condition never held');
}

test('a run writes its files, starts the program in a fresh directory and reads one file back', async () => {
  const ran = await programs.run(
    call([['copy'], ['in.txt'], ['out.txt']], {
      inputs: [{ path: 'in.txt', bytes: text('a CV') }],
    }),
  );
  assert.ok('exit' in ran);
  assert.deepEqual([ran.exit, ran.signal, ran.late], [0, null, false]);
  assert.ok(ran.output instanceof Uint8Array);
  assert.equal(new TextDecoder().decode(ran.output), 'a CV');
});

test('the program is found only at an absolute path that is a file to run, never by a name', () => {
  assert.equal(programs.installed(['/no/such/program', STAND_IN]), STAND_IN);
  // `sh` lies in PATH, the relative path leads to the stand-in from here, and a directory and a
  // file without the right to run are no program
  const fromHere = relative(process.cwd(), STAND_IN);
  assert.equal(programs.installed(['sh', fromHere, TEMP, RUNNING]), undefined);
  assert.equal(programs.directoryOf(STAND_IN), realpathSync(join(STAND_IN, '..')));
});

test('only the variables of the call reach the program, and it runs in the directory of the run', async t => {
  const out = scratch(t);
  const [where, vars] = [join(out, 'where'), join(out, 'vars')];
  const ran = await programs.run(call([['where'], [where], [vars]], { env: { ONLY: ['one'] } }));
  assert.ok('exit' in ran);
  const directory = readFileSync(where, 'utf8').trim();
  assert.match(directory, new RegExp(`^${TEMP}/adx-run-[A-Za-z0-9]+$`));
  assert.equal(existsSync(directory), false);
  const names = [...readFileSync(vars, 'utf8').matchAll(/^(\w+)=/gm)].map(([, name]) => name);
  // the shell exports its own PWD, bash its SHLVL and _ too, and with them nothing of the
  // process of the test
  assert.deepEqual(
    names.filter(name => ['PWD', 'SHLVL', '_'].includes(name ?? '') === false),
    ['ONLY'],
  );
});

test('adx writes the directory of the run into an argument, and the result holds it nowhere', async () => {
  const args = [['echo'], ['file://', { inside: 'profile' }, '|', { inside: '' }], ['out.txt']];
  const ran = await programs.run(call(args, { limit: 10_000 }));
  assert.ok('exit' in ran && ran.output instanceof Uint8Array);
  const written = new TextDecoder().decode(ran.output);
  assert.match(
    written,
    new RegExp(`^file://${TEMP}/adx-run-[A-Za-z0-9]+/profile\\|${TEMP}/adx-run-[A-Za-z0-9]+$`),
  );
  // the program was handed the path; what adx answers beside the file names it nowhere
  const blamed = await programs.run(call([['blame'], ['cv.docx']]));
  assert.ok('exit' in blamed);
  assert.equal(blamed.err, 'cv.docx is broken, in .\n');
  assert.equal(JSON.stringify(blamed).includes('adx-run-'), false);
});

test('a place that is no place inside the directory of the run is refused, and nothing starts', async t => {
  const out = scratch(t);
  const mark = join(out, 'mark');
  for (const inside of ['../x', 'a/../b', '..', '/etc', 'a//b', 'a/', './a', 'a\0b']) {
    const ran = await programs.run(call([['hang'], [mark], [{ inside }]]));
    assert.deepEqual(ran, { outside: inside }, inside);
  }
  for (const rel of ['', '../x', '/etc/passwd', 'a/../../x']) {
    const taken = await programs.run(call([['say'], ['x'], ['y'], ['0']], { output: rel }));
    assert.deepEqual(taken, { outside: rel }, rel);
    const answered = await programs.run(
      call([['hang'], [mark]], { inputs: [{ path: rel, bytes: text('x') }] }),
    );
    assert.deepEqual(answered, { outside: rel }, rel);
  }
  assert.equal(existsSync(mark), false);
});

test('nothing is written or read through a directory the call linked in or a link the program left', async t => {
  const linked = scratch(t);
  const fonts = { path: 'fonts', link: linked };
  const own = { path: 'fonts/own.txt', bytes: text('x') };
  const answered = await programs.run(
    call([['say'], ['x'], ['y'], ['0']], { inputs: [fonts, own] }),
  );
  assert.deepEqual(answered, { below: 'fonts/own.txt', above: 'fonts' });
  const mocked = await programs.run(call([], { inputs: [fonts], play: { leaves: [own] } }));
  assert.deepEqual(mocked, { below: 'fonts/own.txt', above: 'fonts', mock: true });
  // nor at the directory itself, which a mock's file would be written through
  const at = await programs.run(
    call([], { inputs: [fonts], play: { leaves: [{ path: 'fonts', bytes: text('x') }] } }),
  );
  assert.deepEqual(at, { below: 'fonts', above: 'fonts', mock: true });
  assert.deepEqual(readdirSync(linked), []);
  // an empty directory of inputs, as a directory beside a mocked program is laid, is a directory too
  const empty = await programs.run(
    call([], {
      inputs: [{ path: 'own', empty: true }],
      play: { leaves: [{ path: 'own', bytes: text('x') }] },
    }),
  );
  assert.deepEqual(empty, { below: 'own', above: 'own', mock: true });
  // the program leaves `out` as a link to /etc and `linked.txt` as a link to /etc/hosts
  for (const output of ['out/hosts', 'linked.txt']) {
    const ran = await programs.run(call([['links']], { output }));
    assert.ok('exit' in ran);
    assert.equal(ran.output, 'none', output);
  }
});

test('no place of inputs or of a mock lies below another, whatever the order', async () => {
  const [file, below] = [
    { path: 'a', bytes: text('x') },
    { path: 'a/b', bytes: text('x') },
  ];
  for (const places of [
    [file, below],
    [below, file],
  ]) {
    const answered = await programs.run(call([['say'], ['x'], ['y'], ['0']], { inputs: places }));
    assert.deepEqual(answered, { below: 'a/b', above: 'a' });
    const left = await programs.run(call([], { play: { leaves: places } }));
    assert.deepEqual(left, { below: 'a/b', above: 'a', mock: true });
    const both = await programs.run(
      call([], { inputs: places.slice(0, 1), play: { leaves: places.slice(1) } }),
    );
    assert.deepEqual(both, { below: 'a/b', above: 'a', mock: true });
  }
  // a place that only begins with another lies beside it, and both are written
  const beside = [
    { path: 'in', bytes: text('x') },
    { path: 'in.txt', bytes: text('CV') },
    { path: 'input/in.txt', bytes: text('x') },
  ];
  const copied = await programs.run(call([['copy'], ['in.txt'], ['out.txt']], { inputs: beside }));
  assert.ok('exit' in copied && copied.output instanceof Uint8Array);
  assert.equal(new TextDecoder().decode(copied.output), 'CV');
  // a place that is none is said as that, before it is weighed against the others
  const none = await programs.run(
    call([['say'], ['x'], ['y'], ['0']], { inputs: [file, { path: 'a/../b', bytes: text('x') }] }),
  );
  assert.deepEqual(none, { outside: 'a/../b' });
  // a mock writes a file of inputs anew, as a program does
  const anew = await programs.run(
    call([], {
      inputs: [file],
      output: 'a',
      play: { leaves: [{ path: 'a', bytes: text('new') }] },
    }),
  );
  assert.ok('exit' in anew && anew.output instanceof Uint8Array);
  assert.equal(new TextDecoder().decode(anew.output), 'new');
  // and a place outside the directory that a mock names is the mock's
  const outside = await programs.run(
    call([], { play: { leaves: [{ path: '../x', bytes: text('x') }] } }),
  );
  assert.deepEqual(outside, { outside: '../x', mock: true });
});

test('a directory is linked in, not copied', async t => {
  const fonts = scratch(t);
  const inputs = [{ path: 'fonts', link: fonts }];
  const ran = await programs.run(call([['copy'], ['/etc/hosts'], ['fonts/seen.txt']], { inputs }));
  assert.ok('exit' in ran);
  assert.deepEqual(readdirSync(fonts), ['seen.txt']);
});

test('a file past the limit is not read, and a missing one is none', async () => {
  const inputs = [{ path: 'in.txt', bytes: text('12345') }];
  const large = await programs.run(call([['copy'], ['in.txt'], ['out.txt']], { inputs, limit: 4 }));
  const exact = await programs.run(call([['copy'], ['in.txt'], ['out.txt']], { inputs, limit: 5 }));
  const none = await programs.run(call([['say'], ['plain'], ['wrong'], ['7']]));
  assert.ok('exit' in large && 'exit' in exact && 'exit' in none);
  assert.equal(large.output, 'large');
  assert.ok(exact.output instanceof Uint8Array);
  assert.deepEqual([none.exit, none.out, none.err, none.output], [7, 'plain\n', 'wrong\n', 'none']);
});

test('a program that ends by a signal names it, and one that cannot start says the code', async () => {
  const died = await programs.run(call([['die']]));
  assert.ok('exit' in died);
  assert.deepEqual([died.exit, died.signal, died.late], [null, 'SIGTERM', false]);
  const unstarted = await programs.run(call([], { play: { file: '/no/such/program' } }));
  assert.ok('unstarted' in unstarted);
  assert.equal(unstarted.unstarted, 'ENOENT');
});

test('the removal of the directory of a run changes no directory a link in it leads to', async t => {
  const fonts = scratch(t);
  const below = join(fonts, 'below');
  mkdirSync(below);
  chmodSync(below, 0o500);
  chmodSync(fonts, 0o500);
  // the program locks its own directory, so adx gives the owner its rights on that tree again
  const inputs = [{ path: 'fonts', link: fonts }];
  const ran = await programs.run(call([['lock'], ['500'], ['.']], { inputs }));
  const modes = [fonts, below].map(path => statSync(path).mode & 0o777);
  // the scratch directory can go again, whatever the checks below say
  chmodSync(fonts, 0o700);
  chmodSync(below, 0o700);
  assert.ok('exit' in ran && ran.output instanceof Uint8Array);
  assert.deepEqual(modes, [0o500, 0o500]);
});

test('a run past its time is stopped with every child in its group, and its directory is removed', async t => {
  const mark = join(scratch(t), 'mark');
  const ran = await programs.run(call([['hang'], [mark]], { ms: 300 }));
  assert.ok('exit' in ran);
  assert.deepEqual([ran.exit, ran.signal, ran.late, ran.output], [null, 'SIGKILL', true, 'none']);
  const [directory = '', leader, child] = readFileSync(mark, 'utf8').trim().split(' ');
  assert.equal(ran.out, `${leader} ${child}\n`);
  await until(() => alive(Number(leader)) === false && alive(Number(child)) === false);
  assert.match(directory, /adx-run-/);
  assert.equal(existsSync(directory), false);
});

test('a run leaves nothing in the temp directory, whichever way it ends', async t => {
  const temp = scratch(t);
  const { TMPDIR } = process.env;
  process.env.TMPDIR = temp;
  t.after(() => {
    process.env.TMPDIR = TMPDIR ?? TEMP;
  });
  const inputs = [{ path: 'in.txt', bytes: text('x') }];
  const outside = { path: '../x', bytes: text('x') };
  // each way, its call, and whether the run answers the file the program left
  const ways: [string, Call, boolean][] = [
    ['a file read back', call([['copy'], ['in.txt'], ['out.txt']], { inputs }), true],
    ['an exit code', call([['say'], ['x'], ['y'], ['3']], { inputs }), false],
    ['a place outside', call([['copy']], { inputs: [...inputs, outside] }), false],
    [
      'a program that does not start',
      call([], { inputs, play: { file: '/no/such/program' } }),
      false,
    ],
    ['a mock that leaves a file outside', call([], { inputs, play: { leaves: [outside] } }), false],
    // a program decides the modes inside its directory, and adx removes the directory all the same
    ['a directory its owner cannot write', call([['lock'], ['500'], ['.']], { inputs }), true],
    ['a directory below with that mode', call([['lock'], ['500'], ['deep']], { inputs }), true],
    ['a directory below nobody enters', call([['lock'], ['000'], ['deep/er']], { inputs }), true],
    // an entry adx cannot walk ends alone, and the directories beside it get their rights
    ['locked directories beside a branch deeper than any path', call([['deep']], { inputs }), true],
    [
      'locked directories beside names past any path, in one directory',
      call([['beside']], { inputs }),
      true,
    ],
  ];
  for (const [way, given, left] of ways) {
    const ran = await programs.run(given);
    assert.deepEqual(readdirSync(temp), [], way);
    assert.equal('exit' in ran && ran.output instanceof Uint8Array, left, way);
  }
});

for (const [way, stays, ended] of [
  ['that ended', '', [0, null, false]],
  ['past its time', 'stay', [null, 'SIGKILL', true]],
] as const) {
  // the child sleeps a minute, so a run that waited for it is past the time of the test
  test(
    `a run of a program ${way} does not wait for a child that left its group`,
    { timeout: 20_000 },
    async t => {
      const directory = mkdtempSync(join(TEMP, 'adx-test-'));
      const mark = join(directory, 'mark');
      const child = () => Number(readFileSync(mark, 'utf8'));
      // the child is in no group adx ends, so the test ends it, before the file with its id goes
      t.after(() => {
        trySync$(() => process.kill(child(), 'SIGKILL'));
        rmSync(directory, { recursive: true, force: true });
      });
      const began = performance.now();
      const ran = await programs.run(
        call([['away'], [process.execPath], [mark], [stays]], { ms: 3_000 }),
      );
      assert.ok('exit' in ran);
      assert.deepEqual([ran.exit, ran.signal, ran.late], ended);
      assert.equal(alive(child()), true);
      assert.ok(performance.now() - began < 10_000, 'the run waited for the child');
    },
  );
}

// the child sleeps a minute, so a process that waited for it is past the time of the test
test(
  'a tool ends after a run though a child that left the group holds the output',
  {
    timeout: 20_000,
  },
  async t => {
    const directory = mkdtempSync(join(TEMP, 'adx-test-'));
    const mark = join(directory, 'mark');
    const tool = spawn(process.execPath, [LEAVING, mark], { stdio: 'ignore' });
    t.after(() => {
      trySync$(() => process.kill(Number(readFileSync(mark, 'utf8')), 'SIGKILL'));
      tool.kill('SIGKILL');
      rmSync(directory, { recursive: true, force: true });
    });
    assert.deepEqual(await once(tool, 'exit'), [0, null]);
    assert.equal(alive(Number(readFileSync(mark, 'utf8'))), true);
  },
);

test('a program that ends takes the child it left with it, so the run waits for none', async () => {
  const began = performance.now();
  const ran = await programs.run(call([['leave'], ['20']]));
  assert.ok('exit' in ran);
  assert.deepEqual([ran.exit, ran.late], [0, false]);
  // the child holds the output open for 20 seconds, so a run that waited for it took that long
  assert.ok(performance.now() - began < 10_000, 'the run waited for the child');
  await until(() => alive(Number(ran.out)) === false);
});

test('of what a program writes, adx keeps the end', async () => {
  const ran = await programs.run(call([['flood'], ['2000']], { keep: 200 }));
  assert.ok('exit' in ran);
  assert.equal(ran.out.length, 200);
  assert.ok(ran.out.endsWith('line 1999 of the flood\nthe last line\n'));
});

test('a mock plays the program: files left, an exit code with its text, a run stopped late', async () => {
  const inputs = [{ path: 'cv.docx', bytes: text('docx') }];
  const leaves = [{ path: 'out.txt', bytes: text('a PDF') }];
  const left = await programs.run(call([], { inputs, play: { leaves } }));
  const lacking = await programs.run(call([], { inputs, play: { leaves: [] } }));
  const failed = await programs.run(call([], { play: { exit: 3, said: 'no filter' } }));
  const late = await programs.run(call([], { ms: 120_000, play: { late: true } }));
  assert.ok('exit' in left && 'exit' in lacking && 'exit' in failed && 'exit' in late);
  assert.ok(left.output instanceof Uint8Array);
  assert.equal(new TextDecoder().decode(left.output), 'a PDF');
  assert.equal(lacking.output, 'none');
  assert.deepEqual([failed.exit, failed.err, failed.output], [3, 'no filter', 'none']);
  assert.deepEqual([late.exit, late.late, late.ms], [null, true, 120_000]);
});

for (const [way, signal, code] of [
  ['SIGINT', 'SIGINT', null],
  ['SIGTERM', 'SIGTERM', null],
  ['SIGHUP', 'SIGHUP', null],
  ['exit', null, 3],
] as const) {
  test(`a run that ${way} ends takes its program and its directory with it`, async t => {
    const mark = join(scratch(t), 'mark');
    const child = spawn(process.execPath, [RUNNING, mark, way], { stdio: 'ignore' });
    await until(() => existsSync(mark) && readFileSync(mark, 'utf8').endsWith('\n'));
    const [directory = '', leader, sleeper] = readFileSync(mark, 'utf8').trim().split(' ');
    assert.equal(existsSync(directory), true);
    // the directory was seen, so now the process is told to end: by the signal, or by itself
    if (signal === null) writeFileSync(`${mark}.go`, '');
    else child.kill(signal);
    const ended = await once(child, 'exit');
    // the process ends as the signal ends it, with no exit code of adx in its place
    assert.deepEqual(ended, [code, signal]);
    assert.equal(existsSync(directory), false);
    await until(() => alive(Number(leader)) === false && alive(Number(sleeper)) === false);
  });
}

for (const [listener, when, how, signal] of [
  ['once', 'before', 'add', 'SIGINT'],
  ['once', 'during', 'add', 'SIGINT'],
  ['alone', 'before', 'add', 'SIGINT'],
  ['alone', 'during', 'add', 'SIGINT'],
  ['once', 'before', 'add', 'SIGTERM'],
  ['once', 'during', 'prepend', 'SIGINT'],
  ['once', 'between', 'prepend', 'SIGINT'],
  ['alone', 'during', 'prepend', 'SIGINT'],
  ['alone', 'between', 'prepend', 'SIGINT'],
] as const) {
  // `once` cleans up and ends by itself; `alone` sends the signal again when it is the only one
  const ended = listener === 'once' ? [0, null] : [null, signal];
  // between: the listener is added after the first run began and before the second
  const marks = when === 'between' ? ['', '2'] : [''];
  const added = `${how === 'add' ? 'added' : 'put first'} ${when} ${marks.length === 1 ? 'the run' : 'two runs'}`;
  test(
    `a tool with the listener ${listener}, ${added}, ends on ${signal} as it would without adx`,
    { timeout: 20_000 },
    async t => {
      const temp = scratch(t);
      const mark = join(temp, 'mark');
      const child = spawn(process.execPath, [LISTENING, mark, listener, when, how, signal], {
        stdio: 'ignore',
        env: { ...process.env, TMPDIR: temp },
      });
      const pids: number[] = [];
      t.after(() => {
        for (const pid of pids) trySync$(() => process.kill(pid, 'SIGKILL'));
        child.kill('SIGKILL');
      });
      const directories: string[] = [];
      for (const end of marks) {
        const file = `${mark}${end}`;
        await until(() => existsSync(file) && readFileSync(file, 'utf8').endsWith('\n'));
        const [directory = '', leader, sleeper] = readFileSync(file, 'utf8').trim().split(' ');
        directories.push(directory);
        pids.push(Number(leader), Number(sleeper));
      }
      child.kill(signal);
      assert.deepEqual(await once(child, 'exit'), ended);
      // the tool heard the signal once, and its own cleanup came to its end
      assert.equal(readFileSync(`${mark}.heard`, 'utf8'), 'x');
      assert.equal(existsSync(`${mark}.cleaned`), listener === 'once');
      for (const directory of directories) assert.equal(existsSync(directory), false);
      await until(() => pids.every(pid => alive(pid) === false));
    },
  );
}

for (const first of [1, 2]) {
  test(`after an interrupt the tool caught with ${first} live, its next run is watched too`, async t => {
    const temp = scratch(t);
    const mark = join(temp, 'mark');
    const child = spawn(process.execPath, [CAUGHT, mark, String(first)], {
      stdio: 'ignore',
      env: { ...process.env, TMPDIR: temp },
    });
    const pids: number[] = [];
    t.after(() => {
      for (const pid of pids) trySync$(() => process.kill(pid, 'SIGKILL'));
    });
    // the directory a run of the fixture lies in, and whether its program and its child are gone
    const leftBy = async (name: string) => {
      const file = `${mark}.${name}`;
      await until(() => existsSync(file) && readFileSync(file, 'utf8').endsWith('\n'));
      const [directory = '', leader, sleeper] = readFileSync(file, 'utf8').trim().split(' ');
      pids.push(Number(leader), Number(sleeper));
      return {
        directory,
        ended: () => alive(Number(leader)) === false && alive(Number(sleeper)) === false,
      };
    };
    const firsts = await Promise.all(
      Array.from({ length: first }, (_, index) => leftBy(`first${index}`)),
    );
    child.kill('SIGINT');
    const second = await leftBy('second');
    // the interrupt closed every live run, and the tool heard it once
    for (const run of firsts) {
      assert.equal(existsSync(run.directory), false);
      await until(run.ended);
    }
    assert.equal(readFileSync(`${mark}.heard`, 'utf8'), 'x');
    assert.equal(existsSync(second.directory), true);
    child.kill('SIGTERM');
    assert.deepEqual(await once(child, 'exit'), [null, 'SIGTERM']);
    assert.equal(existsSync(second.directory), false);
    await until(second.ended);
  });
}

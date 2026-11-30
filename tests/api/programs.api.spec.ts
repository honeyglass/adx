// Decision 105 at the port: one run of a program in a fresh folder, as node/ gives it. The
// program is the repository's own stand-in script; no test starts a program of the system
// beyond /bin/sh and the three it names by path.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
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
const TEMP = realpathSync(tmpdir());

type Call = Parameters<typeof programs.run>[0];

const text = (bytes: string) => new TextEncoder().encode(bytes);

const call = (args: Call['args'], more: Partial<Call> = {}): Call => ({
  args,
  put: [],
  take: 'out.txt',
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
  const folder = mkdtempSync(join(TEMP, 'adx-test-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  return folder;
};

async function until(holds: () => boolean) {
  for (let tries = 0; tries < 500 && holds() === false; tries += 1) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  assert.ok(holds(), 'the condition never held');
}

test('a run writes its files, starts the program in a fresh folder and reads one file back', async () => {
  const ran = await programs.run(
    call([['copy'], ['in.txt'], ['out.txt']], { put: [{ rel: 'in.txt', bytes: text('a CV') }] }),
  );
  assert.ok('exit' in ran);
  assert.deepEqual([ran.exit, ran.signal, ran.late], [0, null, false]);
  assert.ok(ran.taken instanceof Uint8Array);
  assert.equal(new TextDecoder().decode(ran.taken), 'a CV');
});

test('the program is found only at an absolute path that is a file to run, never by a name', () => {
  assert.equal(programs.installed(['/no/such/program', STAND_IN]), STAND_IN);
  // `sh` lies in PATH, the relative path leads to the stand-in from here, and a folder and a
  // file without the right to run are no program
  const fromHere = relative(process.cwd(), STAND_IN);
  assert.equal(programs.installed(['sh', fromHere, TEMP, RUNNING]), undefined);
  assert.equal(programs.folderOf(STAND_IN), realpathSync(join(STAND_IN, '..')));
});

test('only the variables of the call reach the program, and it runs in the folder of the run', async t => {
  const out = scratch(t);
  const [where, vars] = [join(out, 'where'), join(out, 'vars')];
  const ran = await programs.run(call([['where'], [where], [vars]], { env: { ONLY: ['one'] } }));
  assert.ok('exit' in ran);
  const folder = readFileSync(where, 'utf8').trim();
  assert.match(folder, new RegExp(`^${TEMP}/adx-run-[A-Za-z0-9]+$`));
  assert.equal(existsSync(folder), false);
  const names = [...readFileSync(vars, 'utf8').matchAll(/^export (\w+)/gm)].map(([, name]) => name);
  // the shell exports its own PWD, and with it nothing of the process of the test
  assert.deepEqual(
    names.filter(name => ['PWD', 'OLDPWD', 'SHLVL', '_'].includes(name ?? '') === false),
    ['ONLY'],
  );
});

test('adx writes the folder of the run into an argument, and the result holds it nowhere', async () => {
  const args = [['echo'], ['file://', { inside: 'profile' }, '|', { inside: '' }], ['out.txt']];
  const ran = await programs.run(call(args, { limit: 10_000 }));
  assert.ok('exit' in ran && ran.taken instanceof Uint8Array);
  const written = new TextDecoder().decode(ran.taken);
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

test('a place that is no place inside the folder of the run is refused, and nothing starts', async t => {
  const out = scratch(t);
  const mark = join(out, 'mark');
  for (const inside of ['../x', 'a/../b', '..', '/etc', 'a//b', 'a/', './a', 'a\0b']) {
    const ran = await programs.run(call([['hang'], [mark], [{ inside }]]));
    assert.deepEqual(ran, { outside: inside }, inside);
  }
  for (const rel of ['', '../x', '/etc/passwd', 'a/../../x']) {
    const taken = await programs.run(call([['say'], ['x'], ['y'], ['0']], { take: rel }));
    assert.deepEqual(taken, { outside: rel }, rel);
    const put = await programs.run(call([['hang'], [mark]], { put: [{ rel, bytes: text('x') }] }));
    assert.deepEqual(put, { outside: rel }, rel);
  }
  assert.equal(existsSync(mark), false);
});

test('nothing is written or read through a folder the call linked in or a link the program left', async t => {
  const linked = scratch(t);
  const fonts = { rel: 'fonts', link: linked };
  const own = { rel: 'fonts/own.txt', bytes: text('x') };
  const put = await programs.run(call([['say'], ['x'], ['y'], ['0']], { put: [fonts, own] }));
  assert.deepEqual(put, { outside: 'fonts/own.txt' });
  const faked = await programs.run(call([], { put: [fonts], play: { leaves: [own] } }));
  assert.deepEqual(faked, { outside: 'fonts/own.txt' });
  assert.deepEqual(readdirSync(linked), []);
  // the program leaves `out` as a link to /etc and `linked.txt` as a link to /etc/hosts
  for (const take of ['out/hosts', 'linked.txt']) {
    const ran = await programs.run(call([['links']], { take }));
    assert.ok('exit' in ran);
    assert.equal(ran.taken, 'none', take);
  }
});

test('a folder is linked in, not copied', async t => {
  const fonts = scratch(t);
  const put = [{ rel: 'fonts', link: fonts }];
  const ran = await programs.run(call([['copy'], ['/etc/hosts'], ['fonts/seen.txt']], { put }));
  assert.ok('exit' in ran);
  assert.deepEqual(readdirSync(fonts), ['seen.txt']);
});

test('a file past the limit is not read, and a missing one is none', async () => {
  const put = [{ rel: 'in.txt', bytes: text('12345') }];
  const large = await programs.run(call([['copy'], ['in.txt'], ['out.txt']], { put, limit: 4 }));
  const exact = await programs.run(call([['copy'], ['in.txt'], ['out.txt']], { put, limit: 5 }));
  const none = await programs.run(call([['say'], ['plain'], ['wrong'], ['7']]));
  assert.ok('exit' in large && 'exit' in exact && 'exit' in none);
  assert.equal(large.taken, 'large');
  assert.ok(exact.taken instanceof Uint8Array);
  assert.deepEqual([none.exit, none.out, none.err, none.taken], [7, 'plain\n', 'wrong\n', 'none']);
});

test('a program that ends by a signal names it, and one that cannot start says the code', async () => {
  const died = await programs.run(call([['die']]));
  assert.ok('exit' in died);
  assert.deepEqual([died.exit, died.signal, died.late], [null, 'SIGTERM', false]);
  const unstarted = await programs.run(call([], { play: { file: '/no/such/program' } }));
  assert.ok('unstarted' in unstarted);
  assert.equal(unstarted.unstarted, 'ENOENT');
});

test('a run past its time is stopped with every child it started, and its folder is removed', async t => {
  const mark = join(scratch(t), 'mark');
  const ran = await programs.run(call([['hang'], [mark]], { ms: 300 }));
  assert.ok('exit' in ran);
  assert.deepEqual([ran.exit, ran.signal, ran.late, ran.taken], [null, 'SIGKILL', true, 'none']);
  const [folder = '', leader, child] = readFileSync(mark, 'utf8').trim().split(' ');
  assert.equal(ran.out, `${leader} ${child}\n`);
  await until(() => alive(Number(leader)) === false && alive(Number(child)) === false);
  assert.match(folder, /adx-run-/);
  assert.equal(existsSync(folder), false);
});

test('a run leaves nothing in the temp folder, whichever way it ends', async t => {
  const temp = scratch(t);
  const { TMPDIR } = process.env;
  process.env.TMPDIR = temp;
  t.after(() => {
    process.env.TMPDIR = TMPDIR ?? TEMP;
  });
  const put = [{ rel: 'in.txt', bytes: text('x') }];
  const outside = { rel: '../x', bytes: text('x') };
  const ways: [string, Call][] = [
    ['a file read back', call([['copy'], ['in.txt'], ['out.txt']], { put })],
    ['an exit code', call([['say'], ['x'], ['y'], ['3']], { put })],
    ['a refusal after a file was written', call([['copy']], { put: [...put, outside] })],
    ['a program that does not start', call([], { put, play: { file: '/no/such/program' } })],
    ['a fake that leaves a file outside', call([], { put, play: { leaves: [outside] } })],
  ];
  for (const [way, given] of ways) {
    await programs.run(given);
    assert.deepEqual(readdirSync(temp), [], way);
  }
});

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

test('a fake plays the program: files left, an exit code with its text, a run stopped late', async () => {
  const put = [{ rel: 'cv.docx', bytes: text('docx') }];
  const leaves = [{ rel: 'out.txt', bytes: text('a PDF') }];
  const left = await programs.run(call([], { put, play: { leaves } }));
  const lacking = await programs.run(call([], { put, play: { leaves: [] } }));
  const failed = await programs.run(call([], { play: { exit: 3, said: 'no filter' } }));
  const late = await programs.run(call([], { ms: 120_000, play: { late: true } }));
  assert.ok('exit' in left && 'exit' in lacking && 'exit' in failed && 'exit' in late);
  assert.ok(left.taken instanceof Uint8Array);
  assert.equal(new TextDecoder().decode(left.taken), 'a PDF');
  assert.equal(lacking.taken, 'none');
  assert.deepEqual([failed.exit, failed.err, failed.taken], [3, 'no filter', 'none']);
  assert.deepEqual([late.exit, late.late, late.ms], [null, true, 120_000]);
});

for (const [way, signal, code] of [
  ['SIGINT', 'SIGINT', null],
  ['SIGTERM', 'SIGTERM', null],
  ['SIGHUP', 'SIGHUP', null],
  ['exit', null, 3],
] as const) {
  test(`a run that ${way} ends takes its program and its folder with it`, async t => {
    const mark = join(scratch(t), 'mark');
    const child = spawn(process.execPath, [RUNNING, mark, way], { stdio: 'ignore' });
    await until(() => existsSync(mark) && readFileSync(mark, 'utf8').endsWith('\n'));
    const [folder = '', leader, sleeper] = readFileSync(mark, 'utf8').trim().split(' ');
    assert.equal(existsSync(folder), true);
    // the folder was seen, so now the process is told to end: by the signal, or by itself
    if (signal === null) writeFileSync(`${mark}.go`, '');
    else child.kill(signal);
    const ended = await once(child, 'exit');
    // the process ends as the signal ends it, with no exit code of adx in its place
    assert.deepEqual(ended, [code, signal]);
    assert.equal(existsSync(folder), false);
    await until(() => alive(Number(leader)) === false && alive(Number(sleeper)) === false);
  });
}

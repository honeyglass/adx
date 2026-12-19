import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';

const FIXTURE = fileURLToPath(new URL('../fixtures/conformance.fixture.ts', import.meta.url));

/**
 * Two minutes for one test of the fixture in its process, from the start of the process to its end:
 * about six times the longest such run inside `pnpm test` on a laptop, and twice that run on a
 * runner three times slower, so only a hang reaches it, however many tests the fixture holds.
 */
const TIMEOUT_MS = 120_000;

/** One line of TAP that ends a test: its indent, whether it passed, and its name. */
const RESULT = /^( *)(ok|not ok) \d+ - (.+?)(?: # .*)?$/;

/**
 * @returns the pattern of node:test's `--test-name-pattern` and `--test-skip-pattern` that matches
 * each of the names whole and nothing else; it escapes the syntax characters of ECMAScript's
 * regular expressions (SyntaxCharacter)
 */
function namePattern(names: string[]) {
  return `^(?:${names.map(name => name.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('|')})$`;
}

/**
 * Runs the tests of the fixture the filter selects in a test runner of its own, since node:test
 * runs no files from inside a test, and in a scratch working directory of its own.
 *
 * @param run - what the process runs, the subject of the sentence of a failure
 * @returns each test that ran, by its name, with the names of the probes that failed in it, a test
 * that failed before any probe ran naming itself, such as the fixture when it does not load; the
 * exit code; and a sentence of what ran and how the process ended, with its output
 */
async function failedProbes(t: TestContext, filter: string, run: string) {
  const cwd = mkdtempSync(join(tmpdir(), 'adx-conformance-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const env = { ...process.env, NODE_TEST_CONTEXT: undefined };
  // no process of its own for the file, so the kill of the limit reaches the test that hangs
  const args = ['--test', '--test-isolation=none', '--test-reporter=tap', filter, FIXTURE];
  const ran = spawn(process.execPath, args, {
    cwd,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: TIMEOUT_MS,
    killSignal: 'SIGKILL',
  });
  let stdout = '';
  let stderr = '';
  ran.stdout.setEncoding('utf8').on('data', (chunk: string) => (stdout += chunk));
  ran.stderr.setEncoding('utf8').on('data', (chunk: string) => (stderr += chunk));
  const [code, signal] = (await once(ran, 'close')) as [number | null, NodeJS.Signals | null];
  assert.equal(signal, null, `${run} did not end within ${TIMEOUT_MS} ms`);
  const failed: Record<string, string[]> = {};
  let probes: string[] = [];
  for (const line of stdout.split('\n')) {
    const [, indent = '', result, name = ''] = RESULT.exec(line) ?? [];
    if (result === undefined) continue;
    if (indent.length > 0 && result === 'not ok') probes.push(name);
    if (indent.length > 0) continue;
    failed[name] = [...probes, ...(result === 'not ok' && probes.length === 0 ? [name] : [])];
    probes = [];
  }
  const tests = Object.keys(failed).map(name => `"${name}"`);
  const ended = `${run} ran ${tests.join(', ') || 'no test'} and ended with exit code ${code}:\n${stdout}${stderr}`;
  return { failed, code, ended };
}

test(
  'conformance passes a tool that keeps the rules, and fails each broken rule alone',
  { concurrency: availableParallelism() },
  async t => {
    const escaped = join(tmpdir(), 'adx-escaped');
    t.after(() => rmSync(escaped, { recursive: true, force: true }));
    // each test of the fixture, with the probes that fail in it
    const expected: Record<string, string[]> = {
      hello: [],
      'hello as a program': [],
      'quoting as a program': [],
      noisy: ['JSON when piped'],
      'unlisted as a program': ['hints that run'],
      unwritten: ['--replace'],
      broken: ['raw JSON input', 'exit codes'],
      leaky: ['dry runs'],
      'leaky as a program': ['dry runs'],
      'sending as a program': ['dry runs'],
      'stray as a program': ['--fields', 'answer schema'],
      polling: [],
      loose: ['nothing passes silently'],
      listless: ['options that list'],
      commandless: ['values outside a list'],
      templated: ['input hardening'],
      unstarted: ['start answer'],
      unprintable: ['schema at run time', 'exit codes'],
      unexampled: ['raw JSON input'],
      misgiven: ['hints that run'],
      // the kit reads the line of each step, and one that is no plain call does not run
      'unquoted as a program': ['hints that run'],
      skilled: [],
      'skilled without a skill file': ['agent skill'],
      'skilled with a bare file': ['agent skill'],
      'skilled with no file': ['agent skill'],
      // a root that climbs out of the scratch is refused before the kit copies the seed there
      'escaped as a program': ['escaped as a program'],
      // every call refuses the seed of a root the samples move by its variable, so each probe that
      // calls fails
      'hello with a seed of a moved root': [
        'start answer',
        'raw JSON input',
        'dry runs',
        'nothing passes silently',
        'options that list',
        'input hardening',
      ],
      'hello as a program beside files named like its words': [],
      // a mock no program can reach is refused before a server starts, and none stays open
      'fixed as a program': ['fixed as a program'],
      'hello as a program beside a local server': [],
      taking: [],
      shipped: [],
      // each subtest of leaky fails by the one probe it fails alone, the second though the first
      // left the same file in the working directory, and hello between them fails none, as alone
      'leaky, hello and leaky again in one process, each judged as alone': [
        'dry runs',
        'leaky',
        'dry runs',
        'leaky again',
      ],
    };
    const names = Object.keys(expected);
    await Promise.all([
      ...Object.entries(expected).map(([name, probes]) =>
        t.test(name, async t => {
          const filter = `--test-name-pattern=${namePattern([name])}`;
          const run = `the run of the test "${name}" of the fixture`;
          const { failed, code, ended } = await failedProbes(t, filter, run);
          const ran = Object.keys(failed);
          const missing = ran.length === 0 && code === 0;
          assert.deepEqual(ran, [name], missing ? `the fixture has no test "${name}"` : ended);
          assert.deepEqual(failed[name], probes);
        }),
      ),
      t.test('the fixture holds no test this file does not expect', async t => {
        const filter = `--test-skip-pattern=${namePattern(names)}`;
        const run = 'the run of the tests of the fixture this file does not expect';
        const { failed, code, ended } = await failedProbes(t, filter, run);
        assert.deepEqual({ ran: Object.keys(failed), code }, { ran: [], code: 0 }, ended);
      }),
    ]);
    assert.equal(existsSync(escaped), false);
  },
);

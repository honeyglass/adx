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

const TIMEOUT_MS = 120_000;

const RESULT = /^( *)(ok|not ok) \d+ - (.+?)(?: # .*)?$/;

function namePattern(names: string[]) {
  return `^(?:${names.map(name => name.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('|')})$`;
}

async function failedProbes(t: TestContext, filter: string, run: string) {
  const cwd = mkdtempSync(join(tmpdir(), 'adx-conformance-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const env = { ...process.env, NODE_TEST_CONTEXT: undefined };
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
      'unquoted as a program': ['hints that run'],
      skilled: [],
      'skilled without a skill file': ['agent skill'],
      'skilled with a bare file': ['agent skill'],
      'skilled with no file': ['agent skill'],
      'escaped as a program': ['escaped as a program'],
      'hello with a seed of a moved root': [
        'start answer',
        'raw JSON input',
        'dry runs',
        'nothing passes silently',
        'options that list',
        'input hardening',
      ],
      'hello as a program beside files named like its words': [],
      'fixed as a program': ['fixed as a program'],
      'hello as a program beside a local server': [],
      taking: [],
      shipped: [],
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

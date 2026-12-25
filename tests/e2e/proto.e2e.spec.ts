import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { globSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { PROTO } from '../utils/program.ts';

const TIMEOUT_MS = 600_000;

const SUITES: [directory: string, argv: string[]][] = [
  [
    '.',
    [
      '--test-skip-pattern=^the real program sets the page$',
      'examples/hello.test.ts',
      'examples/program.test.ts',
    ],
  ],
  ['tracker', []],
  ['ship', []],
];

for (const [directory, argv] of SUITES) {
  test(`node --test passes in proto/${directory}`, () => {
    const env = { ...process.env, NODE_TEST_CONTEXT: undefined };
    const ran = spawnSync(process.execPath, ['--test', ...argv], {
      cwd: join(PROTO, directory),
      env,
      encoding: 'utf8',
      timeout: TIMEOUT_MS,
      killSignal: 'SIGKILL',
    });
    assert.equal(ran.signal, null, `the suite of proto/${directory} did not end`);
    assert.equal(ran.status, 0, ran.error?.message ?? ran.stdout + ran.stderr);
  });
}

test('every test file of proto/ runs in one of the suites', () => {
  const files = globSync('**/*.test.ts', { cwd: PROTO }).sort();
  const run = files.filter(file =>
    SUITES.some(([directory, argv]) =>
      directory === '.' ? argv.includes(file) : file.startsWith(`${directory}/`),
    ),
  );
  assert.deepEqual(run, files);
});

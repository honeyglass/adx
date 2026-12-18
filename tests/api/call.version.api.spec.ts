import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { effect, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

// A command may name a field version, since --version belongs to the tool called alone.
const release = effect({
  description: 'records a release',
  input: z.object({ version: z.string() }),
  example: { version: '1.2.0' },
  plan: {
    output: z.object({ version: z.string() }),
    run: ({ version }) => ({ version }),
  },
});

const hello = tool({ name: 'hello', version: '0.1.0', description: 'x', commands: { release } });

test('the tool called with --version answers its version, as a field of the result', async () => {
  const piped = await run(hello, ['--version']);
  assert.equal(piped.exitCode, 0);
  assert.deepEqual(answerIn(piped.stdout, z.unknown()).result, { version: '0.1.0' });
  assert.deepEqual(JSON.parse(piped.stdout), {
    ok: true,
    code: 'OK',
    action: 'none',
    state: 'Nothing was changed.',
    result: { version: '0.1.0' },
    issues: [],
    next: [],
  });
  const shown = await run(hello, ['--version'], { tty: true });
  assert.match(shown.stdout, /\nresult:\n {2}version {2}0\.1\.0\n$/);
});

test('--version with a command is that command field, and anywhere else no option', async () => {
  const recorded = await run(hello, ['release', '--version', '2.0.0', '--dry-run']);
  assert.deepEqual(answerIn(recorded.stdout, z.unknown()).result, { version: '2.0.0' });
  const valued = await run(hello, ['--version=1']);
  assert.deepEqual(
    answerIn(valued.stdout, z.unknown()).issues?.map(i => i.code),
    ['OPTION_BEFORE_COMMAND'],
  );
});

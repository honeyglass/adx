// Guide, "Testing your tool": a tool with a data directory.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conformance, run } from '@honeyglass/adx/test';
import { add, hello } from '../hello2.ts';

const samples = { seed: { home: 'tests/seed' }, skillFile: 'SKILL.md' }; // the seed holds the friend ada

test('hello keeps the agent rules', t => conformance(t, hello, samples));

test('a taken name needs --replace', async () => {
  const friend = { name: 'ada', lang: 'en' };
  const refused = await add.invoke(friend, samples);
  assert.equal(refused.issues?.[0]?.code, 'ALREADY_EXISTS');
  const options = { ...samples, replace: true };
  const replaced = await add.invoke(friend, options);
  assert.equal(replaced.result?.replaces, true);
});

test('a person at a terminal reads text', async () => {
  const { exitCode, stdout } = await run(hello, ['greet', '--name', 'Ada'], {
    ...samples,
    tty: true,
  });
  assert.equal(exitCode, 0);
  assert.equal(
    stdout,
    'ok      true\ncode    OK\naction  none\nstate   Nothing was changed.\n\nresult:\n  Hello, Ada!\n',
  );
});

test('the input can come through stdin', async () => {
  const stdin = '{"name":"Ada","lang":"de"}';
  const { stdout } = await run(hello, ['greet', '--input', '-'], { ...samples, stdin });
  assert.equal(JSON.parse(stdout).result.greeting, 'Hallo, Ada!');
});

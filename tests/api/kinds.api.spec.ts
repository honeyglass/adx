import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { code, list, read, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const blankName = code('BLANK_NAME', 'fix', 'Pass a name with a letter in it');
const shortName = code('SHORT_NAME', 'fix', 'Pass a name of two letters or more');

const ran: string[] = [];

const greet = read({
  description: 'greets one person',
  input: z.object({ name: z.string(), times: z.number().default(1) }),
  example: { name: 'Ada' },
  check: ({ name }) => [
    ...(name.trim() === '' ? [blankName.at('name')] : []),
    ...(name.length < 2 ? [shortName.at('name')] : []),
  ],
  run: ({ name }) => {
    ran.push(name);
    return { greeting: `Hello, ${name}!` };
  },
  text: result => result.greeting,
});

const Language = z.object({ code: z.string(), name: z.string() });

const languages = list({
  description: 'lists the languages',
  item: Language,
  key: 'code',
  outline: ['name'],
  pageSize: 2,
  run: (_, { page }) => ({ items: [{ code: 'de', name: 'German' }], total: page.size }),
});

const sized = list({
  description: 'answers the size of its page',
  item: Language,
  key: 'code',
  outline: ['name'],
  run: (_, { page }) => ({ items: [], total: page.size }),
});

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: { greet, languages, sized },
});

test('check answers every issue at once, and the handler runs only when it passed', async () => {
  ran.length = 0;
  const { exitCode, stdout } = await run(hello, ['greet', '--name', ' ']);
  assert.equal(exitCode, 1);
  assert.deepEqual(
    answerIn(stdout, z.unknown()).issues?.map(i => [i.code, i.path]),
    [
      ['BLANK_NAME', 'name'],
      ['SHORT_NAME', 'name'],
    ],
  );
  assert.deepEqual(ran, []);
});

test('check runs only on an input that passed the schema', async () => {
  ran.length = 0;
  const { stdout } = await run(hello, ['greet', '--times', 'x']);
  assert.deepEqual(
    answerIn(stdout, z.unknown()).issues?.map(i => i.code),
    ['INVALID_INPUT', 'INVALID_INPUT'],
  );
  assert.deepEqual(ran, []);
});

test('text sets the terminal form of a read, and JSON stays whole', async () => {
  assert.equal(
    (await run(hello, ['greet', '--name', 'Ada'], { tty: true })).stdout,
    'Hello, Ada!\n',
  );
  assert.equal(
    (await run(hello, ['greet', '--name', 'Ada'])).stdout,
    '{"ok":true,"result":{"greeting":"Hello, Ada!"}}\n',
  );
});

test('a list answers what its handler returns for the page', async () => {
  const { exitCode, stdout } = await run(hello, ['languages']);
  assert.equal(exitCode, 0);
  assert.equal(
    stdout,
    '{"ok":true,"result":{"items":[{"code":"de","name":"German"}],"total":2}}\n',
  );
});

test('a read and a list refuse --dry-run as an unknown option', async () => {
  for (const command of ['greet', 'languages']) {
    const { exitCode, stdout } = await run(hello, [command, '--dry-run']);
    const issues = answerIn(stdout, z.unknown()).issues?.map(i => [i.code, i.path]);
    assert.deepEqual([command, exitCode, issues], [command, 1, [['UNKNOWN_OPTION', 'dry-run']]]);
  }
});

test('a list that names no page size gets a page of 50', async () => {
  const { stdout } = await run(hello, ['sized']);
  assert.equal(stdout, '{"ok":true,"result":{"items":[],"total":50}}\n');
});

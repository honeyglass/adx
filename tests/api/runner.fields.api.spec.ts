import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const HEAD = 'ok      true\ncode    OK\naction  none\nstate   Nothing was changed.\n';

const Language = z.object({
  code: z.string().describe('the language code'),
  name: z.string(),
  formal: z.string().optional(),
});

const GERMAN = { code: 'de', name: 'German', formal: 'Guten Tag' };

const language = read({
  description: 'shows one language in full',
  input: z.object({ code: z.string() }),
  example: { code: 'de' },
  output: Language,
  run: () => GERMAN,
});

const all = read({
  description: 'shows every language',
  output: z.array(Language),
  run: () => [GERMAN, { code: 'eo', name: 'Esperanto' }],
});

const greeting = read({
  description: 'shows a greeting',
  output: z.object({ name: z.string(), tags: z.array(z.string()) }),
  run: () => ({ name: 'German', tags: ['formal', 'casual'] }),
  text: result => result.tags.join(','),
});

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: { language, all, greeting },
});

const answerOf = async (...argv: string[]) => {
  const { exitCode, stdout } = await run(hello, argv);
  return { exitCode, ...answerIn(stdout, z.unknown()) };
};

test('without --fields a read answers everything', async () => {
  assert.deepEqual((await answerOf('language', '--code', 'de')).result, GERMAN);
});

test('--fields answers the named fields, each whole, of an object or of each item', async () => {
  assert.deepEqual((await answerOf('language', '--code', 'de', '--fields', 'code,formal')).result, {
    code: 'de',
    formal: 'Guten Tag',
  });
  assert.deepEqual((await answerOf('all', '--fields', 'name')).result, [
    { name: 'German' },
    { name: 'Esperanto' },
  ]);
  // invoke takes the fields as a field of its input
  const invoked = await language.invoke({ code: 'de', fields: ['code', 'formal'] });
  assert.deepEqual(invoked.result, { code: 'de', formal: 'Guten Tag' });
});

test('--fields alone lists the fields of the answer', async () => {
  const { exitCode, result } = await answerOf('language', '--fields');
  assert.equal(exitCode, 0);
  assert.deepEqual(result, {
    option: 'fields',
    values: [
      { value: 'code', description: 'the language code' },
      { value: 'name' },
      { value: 'formal' },
    ],
  });
  const { stdout } = await run(hello, ['language', '--fields'], { tty: true });
  assert.equal(stdout, `${HEAD}\nresult:\n  option  fields\n  values  code, name, formal\n`);
});

test('a field the answer does not have is refused with the call that lists them', async () => {
  const { exitCode, issues } = await answerOf('language', '--code', 'de', '--fields', 'code,nmae');
  assert.equal(exitCode, 1);
  assert.deepEqual(
    issues.map(i => [i.code, i.path, i.values, i.next[0]?.command]),
    [
      [
        'NOT_IN_LIST',
        'fields',
        [
          { value: 'code', description: 'the language code' },
          { value: 'name' },
          { value: 'formal' },
        ],
        'hello language --fields',
      ],
    ],
  );
});

test("at a terminal, a cut answer prints in adx's own form, not by the text of the whole", async () => {
  const whole = await run(hello, ['greeting'], { tty: true });
  assert.equal(whole.stdout, `${HEAD}\nresult:\n  formal,casual\n`);
  const cut = await run(hello, ['greeting', '--fields', 'name'], { tty: true });
  assert.deepEqual([cut.exitCode, cut.stdout], [0, `${HEAD}\nresult:\n  name  German\n`]);
});

test('--fields comes once, with a value or alone', async () => {
  for (const argv of [
    ['language', '--fields', 'code', '--fields'],
    ['language', '--fields', '--fields'],
  ]) {
    const { exitCode, issues } = await answerOf(...argv);
    assert.deepEqual(
      [argv, exitCode, issues.map(i => [i.code, i.path])],
      [argv, 1, [['REPEATED_OPTION', 'fields']]],
    );
  }
});

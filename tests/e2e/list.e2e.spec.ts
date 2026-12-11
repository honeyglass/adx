// proto/examples/list.ts as a program, with the answers of "A command that returns a long list".
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { answerIn } from '../utils/answer.ts';
import { PROTO, program, scratch } from '../utils/program.ts';

const LIST = join(PROTO, 'examples', 'list.ts');
const Items = z.object({ items: z.array(z.unknown()), total: z.number() });

const hello = (home: string, ...argv: string[]) => program(LIST, argv, { home });

test('lists the languages a page at a time, and names the command for one', async t => {
  const home = await scratch(t);
  const listed = answerIn((await hello(home, 'languages')).stdout, Items);
  assert.deepEqual(
    [listed.result?.items[0], listed.result?.total],
    [{ code: 'ar', name: 'Arabic' }, 11],
  );
  assert.deepEqual(listed.next, [
    { description: 'the following page', command: 'hello languages --page 10' },
    { description: 'shows one language in full', command: 'hello language', requires: ['lang'] },
  ]);
  const following = answerIn((await hello(home, 'languages', '--page', '10')).stdout, Items);
  assert.deepEqual(following.result?.items, [{ code: 'pt', name: 'Portuguese' }]);
  const shown = answerIn((await hello(home, 'language', '--lang', 'eo')).stdout, z.unknown());
  assert.deepEqual(shown.result, { code: 'eo', name: 'Esperanto', hello: 'Saluton' });
});

test('answers the fields a call names, each whole', async t => {
  const home = await scratch(t);
  const named = answerIn((await hello(home, 'languages', '--fields', 'code,formal')).stdout, Items);
  assert.deepEqual(named.result?.items[0], { code: 'ar', formal: 'As-salamu alaykum' });
  const Values = z.object({ values: z.array(z.object({ value: z.string() })) });
  const fields = answerIn((await hello(home, 'languages', '--fields')).stdout, Values);
  assert.deepEqual(
    fields.result?.values.map(v => v.value),
    ['code', 'name', 'hello', 'formal'],
  );
});

test('refuses a language the list does not hold, with the list as the command that helps', async t => {
  const home = await scratch(t);
  const { exitCode, stdout } = await hello(home, 'language', '--lang', 'xx');
  const issue = answerIn(stdout, z.unknown()).issues?.[0];
  assert.deepEqual(
    [exitCode, issue?.code, issue?.path, issue?.command],
    [1, 'LANGUAGE_NOT_FOUND', 'lang', 'hello languages'],
  );
});

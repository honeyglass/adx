import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { global, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const project = global({
  input: z.object({ project: z.string().describe('the project key') }),
  example: { project: 'web' },
});

const AddInput = z.object({
  name: z.string().describe("the friend's short name"),
  lang: z.string().default('en').describe('the language code'),
  tags: z.array(z.string()).optional(),
  people: z.array(z.object({ name: z.string() })).optional(),
});

const add = project.effect({
  description: 'remembers a friend',
  input: AddInput,
  example: { name: 'ada' },
  plan: {
    output: z.object({ project: z.string(), ...AddInput.shape }),
    run: friend => friend,
  },
});

const tracker = tool({
  name: 'tracker',
  version: '0.1.0',
  description: 'x',
  global: project,
  commands: {
    friends: {
      add,
      count: project.read({ description: 'counts friends', output: z.number(), run: () => 0 }),
    },
  },
});

test('--help answers the fields and the options of adx in one list options, and the example, and runs nothing', async () => {
  const { exitCode, stdout } = await run(tracker, ['friends', 'add', '--help']);
  assert.equal(exitCode, 0);
  const expected = {
    command: 'tracker friends add',
    description: 'remembers a friend',
    options: [
      {
        option: '--project',
        field: 'project',
        type: 'string',
        description: 'the project key',
        required: true,
        global: true,
      },
      {
        option: '--name',
        field: 'name',
        type: 'string',
        description: "the friend's short name",
        required: true,
      },
      {
        option: '--lang',
        field: 'lang',
        type: 'string',
        description: 'the language code',
        default: 'en',
      },
      { option: '--tags', field: 'tags', type: 'string', repeats: true },
      // a field only --input takes has no option of its own
      { field: 'people', type: 'json' },
      { option: '--input', type: 'json', description: 'the whole input as one JSON object' },
      {
        option: '--output',
        type: 'string',
        description: 'the form of the output, text or json, in place of the one stdout picks',
      },
      { option: '--help', type: 'boolean', description: 'shows what the command takes' },
      { option: '--dry-run', type: 'boolean', description: 'runs plan only and changes nothing' },
      {
        option: '--replace',
        type: 'boolean',
        description: 'lets a write replace a file that holds other bytes, or a link',
      },
    ],
    // the example of the whole input, with the global fields of the global example
    example: { project: 'web', name: 'ada' },
  };
  // input and answer are the JSON Schemas the next test holds against schema
  const { input, answer, ...facts } = z
    .record(z.string(), z.unknown())
    .parse(answerIn(stdout, z.unknown()).result);
  // as text, so the order of the keys of each entry counts too
  assert.equal(JSON.stringify(facts), JSON.stringify(expected));
  // a command without a required field of its own has the global example as its own
  const count = await run(tracker, ['friends', 'count', '--help']);
  assert.deepEqual(
    z.object({ example: z.unknown() }).parse(answerIn(count.stdout, z.unknown()).result).example,
    { project: 'web' },
  );
});

test('--help as JSON is the answer of schema for the same command', async () => {
  const help = answerIn((await run(tracker, ['friends', 'add', '--help'])).stdout, z.unknown());
  const shown = answerIn((await run(tracker, ['schema', 'friends', 'add'])).stdout, z.unknown());
  assert.deepEqual(help.result, shown.result);
  assert.deepEqual(Object.keys(help.result ?? {}), [
    'command',
    'description',
    'input',
    'options',
    'example',
    'answer',
  ]);
});

test('--help at a terminal prints the head, then its text for people in result', async () => {
  const { stdout } = await run(tracker, ['friends', 'add', '--help'], { tty: true });
  assert.equal(
    stdout,
    [
      'ok      true',
      'code    OK',
      'action  none',
      'state   Nothing was changed.',
      '',
      'result:',
      '  tracker friends add: remembers a friend',
      '',
      '    --project <string>  the project key; required',
      "    --name <string>     the friend's short name; required",
      '    --lang <string>     the language code; default "en"',
      '    --tags <string>     repeats',
      '    people              only in --input',
      '    --input <json>      the whole input as one JSON object',
      '    --output <string>   the form of the output, text or json, in place of the one stdout picks',
      '    --help              shows what the command takes',
      '    --dry-run           runs plan only and changes nothing',
      '    --replace           lets a write replace a file that holds other bytes, or a link',
      '',
      '  example  {"project":"web","name":"ada"}',
      '',
    ].join('\n'),
  );
});

test('--help still refuses the mistakes of the call', async () => {
  const { exitCode, stdout } = await run(tracker, ['friends', 'add', '--help', '--nmae', 'x']);
  assert.equal(exitCode, 1);
  assert.deepEqual(
    answerIn(stdout, z.unknown()).issues?.map(i => i.code),
    ['UNKNOWN_OPTION'],
  );
});

// The form of the command line: a resolved step as a line, and an answer as a way writes it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { lineStep, LineStep } from '#command';
import {
  answerSchema,
  callStep,
  fieldsStep,
  Issue,
  issueAnswer,
  knownSchemaStep,
  personStep,
  refusalAnswer,
  Refused,
  refusedWith,
  schemaStep,
  staticStepAnswer,
  step,
  successAnswer,
  writtenAnswer,
} from '#core';
import type { ResolvedStep, TargetField } from '#core';
import { trySync$ } from '@honeyglass/utils/ts';

const field = (name: string, type: TargetField['type'], repeats = false): TargetField => ({
  field: name,
  option: name,
  type,
  repeats,
  required: false,
  global: false,
});

test('a step for the person, to a call of adx and to schema are written as a line', () => {
  const called = callStep('greets', ['hello', 'greet', '--name', "Ada O'Hara"]);
  assert.deepEqual(lineStep(staticStepAnswer(step('ask the person'), 'x'), 'hello'), {
    description: 'ask the person',
  });
  assert.deepEqual(lineStep(staticStepAnswer(called, 'x'), 'hello'), {
    description: 'greets',
    command: "hello greet --name 'Ada O'\\''Hara'",
  });
  assert.deepEqual(
    lineStep({ kind: 'schema', description: 'shows a schema', name: 'person' }, 'hello'),
    {
      description: 'shows a schema',
      command: 'hello schema person',
    },
  );
  assert.deepEqual(lineStep({ kind: 'schema', description: 'shows all', name: '' }, 'hello'), {
    description: 'shows all',
    command: 'hello schema',
  });
});

test('a step to a name schema knows and a step to the fields of an answer resolve without a call, and a name to check does not', () => {
  const takes = knownSchemaStep('shows what greet takes', 'greet');
  assert.deepEqual(lineStep(staticStepAnswer(takes, 'x'), 'hello'), {
    description: 'shows what greet takes',
    command: 'hello schema greet',
  });
  const every = knownSchemaStep('shows every command and its input', '');
  assert.deepEqual(lineStep(staticStepAnswer(every, 'x'), 'hello'), {
    description: 'shows every command and its input',
    command: 'hello schema',
  });
  const listed = field('fields', 'string');
  const fields = fieldsStep('lists the fields of the answer', ['hello', 'languages'], listed);
  assert.deepEqual(lineStep(staticStepAnswer(fields, 'x'), 'hello'), {
    description: 'lists the fields of the answer',
    command: 'hello languages --fields',
  });
  const { error } = trySync$(() => staticStepAnswer(schemaStep('shows a schema', 'nope'), 'x'));
  assert.ok(error instanceof Refused);
  assert.deepEqual([error.kind, error.issues.map(issue => issue.code)], ['bug', ['DECLARATION']]);
});

test('a step to a command is written with its values, its directories, its list and its options, in that order', () => {
  const resolved: ResolvedStep = {
    kind: 'command',
    description: 'lists the tickets',
    call: ['tracker', 'tickets', 'list'],
    given: [
      { field: field('project', 'string'), value: 'checkout web' },
      { field: field('open', 'boolean'), value: true },
      { field: field('archived', 'boolean'), value: false },
      { field: field('label', 'string', true), value: ['bug', 'ui'] },
      { field: field('limit', 'number'), value: 5 },
    ],
    directories: [{ option: 'home', directory: '/data/tracker' }],
    listed: field('state', 'string'),
    options: { fields: ['id', 'title'], cursor: '10' },
    requires: ['team'],
  };
  assert.deepEqual(lineStep(resolved, 'tracker'), {
    description: 'lists the tickets',
    command:
      "tracker tickets list --project 'checkout web' --open --label bug --label ui --limit 5 --input '{\"archived\":false}' --home /data/tracker --state --fields id,title --cursor 10",
    requires: ['team'],
  });
  const retried: ResolvedStep = {
    kind: 'command',
    description: 'lists the tickets',
    call: ['tracker', 'tickets', 'list'],
    given: [],
    directories: [],
    options: { replace: true, dryRun: true },
    requires: [],
  };
  assert.deepEqual(lineStep(retried, 'tracker'), {
    description: 'lists the tickets',
    command: 'tracker tickets list --replace --dry-run',
  });
});

test('where no tool answers, only a step for the person is written', () => {
  assert.deepEqual(personStep({ kind: 'person', description: 'ask the person' }), {
    description: 'ask the person',
  });
  const asked = new Issue().next(step('ask the person'));
  assert.deepEqual(issueAnswer(asked).next, [{ description: 'ask the person' }]);
  const { error } = trySync$(() =>
    personStep({ kind: 'schema', description: 'shows the schema of person', name: 'person' }),
  );
  assert.ok(error instanceof Refused);
  assert.deepEqual(
    [error.kind, error.issues.map(issue => [issue.code, issueAnswer(issue).message])],
    [
      'bug',
      [
        [
          'INTERNAL_ERROR',
          'a step names the command that shows the schema of person, and no way writes it where no tool answers',
        ],
      ],
    ],
  );
});

test('an answer is written with the writer of its way, in the order of its keys, and fits the schema of that way', () => {
  const answer = successAnswer({ n: 1 }, { next: [staticStepAnswer(step('one'), 'x')] });
  const written = writtenAnswer({ answer }, resolved => lineStep(resolved, 'hello'));
  assert.equal(written.err, '');
  assert.deepEqual(Object.keys(written.answer), [
    'ok',
    'code',
    'action',
    'state',
    'result',
    'issues',
    'next',
  ]);
  assert.deepEqual(written.answer.next, [{ description: 'one' }]);
  assert.equal(
    answerSchema(z.object({ n: z.number() }), LineStep).safeParse(written.answer).success,
    true,
  );
});

test('a step the writer leaves out is dropped, in next and in the next of an issue, and the err handed in passes through', () => {
  const steps = [staticStepAnswer(step('one'), 'x'), staticStepAnswer(step('two'), 'x')];
  const leaveOut = (resolved: ResolvedStep) =>
    resolved.description === 'two' ? undefined : lineStep(resolved, 'hello');
  const answer = successAnswer({ n: 1 }, { next: steps });
  const written = writtenAnswer({ answer, err: 'the chain of a bug\n' }, leaveOut);
  assert.deepEqual(written.answer.next, [{ description: 'one' }]);
  assert.equal(written.err, 'the chain of a bug\n');
  const issue = new Issue().next(step('one')).next(step('two'));
  const refused = refusalAnswer(refusedWith([issue], 'Nothing was changed.'));
  const { answer: refusal } = writtenAnswer({ answer: refused }, leaveOut);
  assert.deepEqual(
    refusal.issues.map(one => one.next),
    [[{ description: 'one' }]],
  );
});

test('a writer that refuses is answered as the bug of the tool, with the state the answer held, its chain after the err handed in', () => {
  const shown: ResolvedStep = {
    kind: 'schema',
    description: 'shows the schema of person',
    name: 'person',
  };
  const answer = successAnswer({ n: 1 }, { state: 'Written: notes/a.md.', next: [shown] });
  const { answer: written, err } = writtenAnswer(
    { answer, err: 'the chain of a bug\n' },
    personStep,
  );
  assert.deepEqual(
    [written.ok, written.action, written.state, written.result, written.next],
    [false, 'bug', 'Written: notes/a.md.', null, []],
  );
  assert.deepEqual(
    written.issues.map(issue => [issue.code, issue.message, issue.next]),
    [
      [
        'INTERNAL_ERROR',
        'a step names the command that shows the schema of person, and no way writes it where no tool answers',
        [],
      ],
    ],
  );
  assert.ok(err.startsWith('the chain of a bug\n'), err);
  assert.match(
    err.slice('the chain of a bug\n'.length),
    /the call was refused with INTERNAL_ERROR/,
  );
});

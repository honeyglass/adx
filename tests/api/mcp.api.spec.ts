// The form of MCP, through the door of mcp/: a step as a tool with its arguments.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { trySync$ } from '@honeyglass/utils/ts';
import { answerSchema, issueAnswer, Refused, successAnswer, writtenAnswer } from '#core';
import type { ResolvedStep, TargetField } from '#core';
import { toolName, ToolStep, toolStep } from '#mcp';

const field = (name: string): TargetField => ({
  field: name,
  option: name,
  type: 'string',
  repeats: false,
  required: false,
  global: false,
});
const listed: ResolvedStep = {
  kind: 'command',
  description: 'lists the tickets',
  call: ['tracker', 'tickets', 'list'],
  given: [
    { field: field('project'), value: 'checkout web' },
    { field: field('archived'), value: false },
    { field: field('filter'), value: { label: 'bug' } },
  ],
  directories: [{ option: 'home', directory: '/data/tracker' }],
  options: { fields: ['id', 'title'], cursor: '10', replace: true, dryRun: true },
  requires: ['team'],
};
const bare: ResolvedStep = {
  kind: 'command',
  description: 'lists the tickets',
  call: ['tracker', 'tickets', 'list'],
  given: [],
  directories: [],
  options: {},
  requires: [],
};
const version: ResolvedStep = {
  kind: 'call',
  description: 'answers the version of the tool',
  words: ['hello', '--version'],
};

test('the name of a tool is the words of its command joined by an underscore', () => {
  assert.equal(toolName(['greet']), 'greet');
  assert.equal(toolName(['friends', 'add']), 'friends_add');
});

test('a step to a command is a tool with its arguments: each value as it is, each moved root, each option of adx as its field', () => {
  assert.deepEqual(toolStep(listed), {
    description: 'lists the tickets',
    tool: 'tickets_list',
    arguments: {
      project: 'checkout web',
      archived: false,
      filter: { label: 'bug' },
      home: '/data/tracker',
      fields: ['id', 'title'],
      cursor: '10',
      replace: true,
      dryRun: true,
    },
    requires: ['team'],
  });
  assert.deepEqual(toolStep(bare), {
    description: 'lists the tickets',
    tool: 'tickets_list',
    arguments: {},
  });
});

test('a step to schema names the tool schema, with the name as its one field or with none', () => {
  assert.deepEqual(
    toolStep({ kind: 'schema', description: 'shows what greet takes', name: 'greet' }),
    { description: 'shows what greet takes', tool: 'schema', arguments: { name: 'greet' } },
  );
  assert.deepEqual(toolStep({ kind: 'schema', description: 'shows every command', name: '' }), {
    description: 'shows every command',
    tool: 'schema',
    arguments: {},
  });
});

test('a step for the person has neither a tool nor arguments, and a step that lists is left out', () => {
  assert.deepEqual(toolStep({ kind: 'person', description: 'ask the person' }), {
    description: 'ask the person',
  });
  assert.equal(toolStep({ ...bare, listed: field('state') }), undefined);
});

test('a step to a call only the command line has is refused as a bug of adx', () => {
  const { error } = trySync$(() => toolStep(version));
  assert.ok(error instanceof Refused);
  assert.deepEqual(
    [error.kind, error.issues.map(issue => [issue.code, issueAnswer(issue).message])],
    ['bug', [['INTERNAL_ERROR', 'a step names hello --version, a call only the command line has']]],
  );
});

test('an answer whose step MCP cannot write is the bug, with the state the call left', () => {
  const answer = successAnswer(
    { n: 1 },
    { code: 'APPLIED', state: 'Written: a.txt.', next: [version] },
  );
  const written = writtenAnswer({ answer }, toolStep);
  assert.deepEqual(
    [written.answer.ok, written.answer.action, written.answer.state, written.answer.result],
    [false, 'bug', 'Written: a.txt.', null],
  );
  assert.deepEqual(
    written.answer.issues.map(issue => [issue.code, issue.next]),
    [['INTERNAL_ERROR', []]],
  );
  assert.match(written.err, /the call was refused with INTERNAL_ERROR/);
});

test('an answer in the form of MCP fits its schema, which takes no line', () => {
  const answer = successAnswer({ n: 1 }, { next: [listed] });
  const written = writtenAnswer({ answer }, toolStep).answer;
  const schema = answerSchema(z.object({ n: z.number() }), ToolStep);
  assert.equal(schema.safeParse(written).success, true);
  const lined = { ...written, next: [{ description: 'x', command: 'hello greet' }] };
  assert.equal(schema.safeParse(lined).success, false);
});

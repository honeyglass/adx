import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { trySync$ } from '@honeyglass/utils/ts';
import {
  code,
  envDir,
  issueAnswer,
  read,
  Refused,
  root,
  schema,
  step,
  tool,
} from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

const unknownBlock = code('UNKNOWN_BLOCK', 'fix', 'Pass a block id the profile has');
const home = root('home', envDir('BLOCKS_HOME'), { description: 'holds the files of the test' });

// A pure function knows the block, not the field of the call that named the profile.
const blockIssue = () => unknownBlock.at(['blocks', 'nobody'], 'the profile has no block nobody');

const show = read({
  description: 'shows a profile',
  input: z.object({
    profile: z.string(),
    label: z.array(z.string()).default([]),
    place: z.enum(['below', 'made', 'item', 'root', 'home', 'nowhere']).default('below'),
  }),
  example: { profile: 'acme' },
  values: { profile: () => [{ value: 'acme' }], label: () => [{ value: 'bug' }] },
  output: z.object({}),
  run: ({ place }, { refuse }) => {
    const found = blockIssue();
    if (place === 'below') return refuse(found.at(['profile', ...(found.path ?? [])]));
    if (place === 'made') return refuse(unknownBlock.at(['profile', 'blocks', 'nobody'], 'x'));
    if (place === 'item') return refuse(unknownBlock.issue('taken').at(['label', 0]));
    if (place === 'home') return refuse(found.at(home));
    if (place === 'nowhere')
      return refuse(
        // @ts-expect-error a tool without types places an issue at no place
        found.at(),
        // @ts-expect-error or at a list that names no field first
        found.at([]),
        // @ts-expect-error or at an object that is no root
        found.at({}),
      );
    return refuse(unknownBlock.at(home, 'the data directory holds no CV').at(['profile']));
  },
});

const blocks = tool({
  name: 'blocks',
  version: '1.0.0',
  description: 'shows profiles',
  roots: [home],
  commands: { show },
});

async function issuesOf(...argv: string[]) {
  const directory = mkdtempSync(join(tmpdir(), 'adx-blocks-'));
  const ran = await run(blocks, ['show', '--profile', 'acme', ...argv], {
    env: { BLOCKS_HOME: directory },
  });
  rmSync(directory, { recursive: true, force: true });
  return answerIn(ran.stdout, z.unknown()).issues ?? [];
}

test('an issue placed below a field answers what an issue made there answers', async () => {
  const [placed] = await issuesOf('--place', 'below');
  assert.deepEqual(placed, {
    code: 'UNKNOWN_BLOCK',
    path: 'profile.blocks.nobody',
    message: 'the profile has no block nobody',
    hint: 'Pass a block id the profile has',
    next: [],
  });
  const [made] = await issuesOf('--place', 'made');
  // no list step below a field with a source, either way: the list says what the field or one item
  // may be, nothing deeper
  assert.deepEqual([made?.path, made?.next], ['profile.blocks.nobody', []]);
});

test('an issue placed at one item of a field with a source names the call that lists the field', async () => {
  const [placed] = await issuesOf('--label', 'bug', '--place', 'item');
  assert.equal(placed?.path, 'label.0');
  assert.match(placed?.next[0]?.command ?? '', /^blocks show .*--label$/);
});

test('an issue at a root placed at a field stands at the field alone, its message without the directory', async () => {
  const [placed] = await issuesOf('--place', 'root');
  assert.deepEqual([placed?.path, placed?.message], ['profile', 'the data directory holds no CV']);
});

test('an issue placed at a root stands at the name of the root, its message ended with the directory of the call', async () => {
  const [placed] = await issuesOf('--place', 'home');
  assert.equal(placed?.path, 'home');
  assert.match(placed?.message ?? '', /^the profile has no block nobody, in .*adx-blocks-\w+$/);
});

test('a tool without types that places an issue at no field, path or root answers the DECLARATION at no place', async () => {
  const issues = await issuesOf('--place', 'nowhere');
  const misplaced = [
    'DECLARATION',
    false,
    'an issue of the code UNKNOWN_BLOCK was placed at no field, path or root',
  ];
  assert.deepEqual(
    issues.map(issue => [issue.code, 'path' in issue, issue.message]),
    [misplaced, misplaced, misplaced],
  );
});

test('issueAnswer answers an issue as the answer writes it, its path with dots', () => {
  const found = blockIssue().next(step('ask the person for the block'));
  assert.deepEqual(issueAnswer(found.at(['profile', 'blocks', 'nobody'])), {
    code: 'UNKNOWN_BLOCK',
    path: 'profile.blocks.nobody',
    message: 'the profile has no block nobody',
    hint: 'Pass a block id the profile has',
    next: [{ description: 'ask the person for the block' }],
  });
  assert.deepEqual(issueAnswer(found.at('profile')).path, 'profile');
  assert.deepEqual(issueAnswer(unknownBlock.issue('the profile has no block nobody')), {
    code: 'UNKNOWN_BLOCK',
    message: 'the profile has no block nobody',
    hint: 'Pass a block id the profile has',
    next: [],
  });
});

test('issueAnswer alone writes a step for the person, and refuses a step to a command or to schema, and a step no function of adx made', () => {
  const missing = unknownBlock.issue('the profile has no block nobody');
  const asked = missing.next(step('ask the person for the block'));
  assert.deepEqual(issueAnswer(asked).next, [{ description: 'ask the person for the block' }]);
  // only a call of the tool writes their line, so without it they are a bug of the tool
  for (const helping of [show.step(), schema.step('profile')]) {
    const { error } = trySync$(() => issueAnswer(missing.next(helping)));
    assert.ok(error instanceof Refused, helping.description);
    assert.deepEqual(
      [error.kind, error.issues.map(issue => issue.code)],
      ['bug', ['DECLARATION']],
      helping.description,
    );
  }
  // a tool without types passes a step by hand
  const byHand: unknown = { description: 'lists the blocks', command: 'blocks list | cat' };
  // @ts-expect-error a step is made by command.step(), schema.step() or step(), not by hand
  const { error } = trySync$(() => issueAnswer(missing.next(byHand)));
  assert.ok(error instanceof Refused);
  assert.deepEqual(
    error.issues.map(issue => [issue.code, issueAnswer(issue).message]),
    [
      [
        'DECLARATION',
        'a step of the issue UNKNOWN_BLOCK was not made by command.step(), schema.step() or step()',
      ],
    ],
  );
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { code, envDir, Issue, read, root, step, tool } from '@honeyglass/adx';
import { run } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';
import { diagnosticsOf } from '../utils/source.ts';

const noFormal = code('NO_FORMAL_GREETING', 'fix', 'Greet casually');

test('an issue at a field names the code and the field', () => {
  const issue = noFormal.at('style', 'Esperanto has no formal greeting');
  assert.ok(issue instanceof Issue);
  assert.equal(issue.code, 'NO_FORMAL_GREETING');
  assert.deepEqual(issue.path, ['style']);
});

test('an issue below a field keeps the whole path', () => {
  const issue = noFormal.at(['people', 1, 'lang'], 'Esperanto has no formal greeting');
  assert.deepEqual(issue.path, ['people', 1, 'lang']);
});

test('an issue that concerns no field has no path', () => {
  const issue = noFormal.issue('the server is in maintenance');
  assert.equal(issue.code, 'NO_FORMAL_GREETING');
  assert.equal('path' in issue, false);
});

test('a step given to an issue keeps its code and path', () => {
  const issue = noFormal
    .at('style', 'Esperanto has no formal greeting')
    .next(step('greet casually'));
  assert.equal(issue.code, 'NO_FORMAL_GREETING');
  assert.deepEqual(issue.path, ['style']);
});

test('the compiler says what is missing where an issue is raised without a message, and refuses steps given to issueAnswer', () => {
  const said = diagnosticsOf('proto/examples/refuse.types.ts').map(({ message }) => message);
  assert.equal(said.length, 4);
  for (const message of said.slice(0, 3))
    assert.match(message, /an issue needs a message of its own: say what is wrong in this call/);
  assert.match(said[3] ?? '', /Expected 1 arguments, but got 2/);
});

test('a tool without types that raises an issue without a message answers a DECLARATION bug', async () => {
  const noFriends = code('NO_FRIENDS', 'fix', 'Add a friend first');
  const count = read({
    description: 'counts',
    output: z.object({}),
    // @ts-expect-error a tool without types raises the issue without a message
    run: (_, { refuse }) => refuse(noFriends.issue()),
  });
  const hello = tool({ name: 'hello', version: '0.1.0', description: 'x', commands: { count } });
  const { exitCode, stdout } = await run(hello, ['count']);
  const answer = answerIn(stdout, z.unknown());
  assert.deepEqual([exitCode, answer.action], [2, 'bug']);
  assert.deepEqual(
    answer.issues.map(issue => [issue.code, issue.message]),
    [['DECLARATION', 'the code NO_FRIENDS raised an issue without a message']],
  );
});

test('a tool without types that raises at a field, a path or a root without a message answers the DECLARATION at no place', async () => {
  const noFriends = code('NO_FRIENDS', 'fix', 'Add a friend first');
  const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });
  const count = read({
    description: 'counts',
    output: z.object({}),
    run: (_, { refuse }) =>
      refuse(
        // @ts-expect-error a tool without types raises at a field without a message
        noFriends.at('name'),
        // @ts-expect-error and below a field
        noFriends.at(['people', 1, 'name']),
        // @ts-expect-error and at a root
        noFriends.at(home),
      ),
  });
  const hello = tool({ name: 'hello', version: '0.1.0', description: 'x', commands: { count } });
  const { exitCode, stdout } = await run(hello, ['count']);
  const answer = answerIn(stdout, z.unknown());
  const unsaid = ['DECLARATION', false, 'the code NO_FRIENDS raised an issue without a message'];
  assert.deepEqual([exitCode, answer.action], [2, 'bug']);
  assert.deepEqual(
    answer.issues.map(issue => [issue.code, 'path' in issue, issue.message]),
    [unsaid, unsaid, unsaid],
  );
});

test('a tool without types that raises at no field, path or root answers the DECLARATION at no place', async () => {
  const noFriends = code('NO_FRIENDS', 'fix', 'Add a friend first');
  const count = read({
    description: 'counts',
    output: z.object({}),
    run: (_, { refuse }) =>
      refuse(
        // @ts-expect-error a tool without types raises at no place
        noFriends.at(undefined, 'No friend is stored yet'),
        // @ts-expect-error or at a list that names no field first
        noFriends.at([], 'No friend is stored yet'),
        // @ts-expect-error or at an object that is no root
        noFriends.at({}, 'No friend is stored yet'),
      ),
  });
  const hello = tool({ name: 'hello', version: '0.1.0', description: 'x', commands: { count } });
  const { exitCode, stdout } = await run(hello, ['count']);
  const answer = answerIn(stdout, z.unknown());
  const misplaced = [
    'DECLARATION',
    false,
    'an issue of the code NO_FRIENDS was placed at no field, path or root',
  ];
  assert.deepEqual([exitCode, answer.action], [2, 'bug']);
  assert.deepEqual(
    answer.issues.map(issue => [issue.code, 'path' in issue, issue.message]),
    [misplaced, misplaced, misplaced],
  );
});

import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { envDir, root, tool } from '../../index.ts';
import { Issue, issueAnswer } from '#core';
import { Located, within } from '../../files/located.ts';
import { target } from '../../files/paths.ts';
import { systemIssue } from '../../files/handle.system.ts';
import { scratch } from '../../node/scratch.ts';
import { specOf } from '#tool';

const later = root('later', envDir('LATER_HOME'), { description: 'holds nothing yet' });
const kit = tool({ name: 'later', version: '0', description: 'x', roots: [later], commands: {} });

test('an absolute path into a root that is not there yet is taken, and one beside it is not', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const spec = specOf(kit);
  assert.ok(spec !== undefined);
  const around = { ...made, env: {}, confined: made.directory };
  const call = new Located(spec, around, {}, []);
  const directory = join(made.home, '.later');
  const [inside, beside] = await within(call, async () => [
    target(later, join(directory, 'new', 'b.txt'), 'b', true),
    target(later, join(made.home, 'beside', 'b.txt'), 'b', true),
  ]);
  const failed = { syscall: 'mkdir', code: 'EACCES', path: join(directory, 'new') };
  const refused = await within(call, async () => systemIssue(failed, later, true, undefined));
  const { code, message } = issueAnswer(refused);
  assert.deepEqual([code, message], ['PATH_REFUSED', 'mkdir of new failed with EACCES']);
  assert.ok(inside !== undefined && inside instanceof Issue === false);
  assert.deepEqual(
    [inside.rel, inside.directories],
    ['new/b.txt', [directory, join(directory, 'new')]],
  );
  assert.ok(beside instanceof Issue);
  assert.equal(beside.code, 'PATH_OUTSIDE');
});

// An absolute path the caller chose into a root that is not there yet, and a system error below
// such a root. Only the directory a root has by default can be missing at a call, and the kit puts it
// in a scratch home a test cannot name, so the call is made here from src/, around a scratch home
// of its own.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { envDir, root, tool } from '../../src/index.ts';
import { Issue, issueAnswer } from '../../src/core/index.ts';
import { Located, within } from '../../src/files/located.ts';
import { target } from '../../src/files/paths.ts';
import { systemIssue } from '../../src/files/system.ts';
import { scratch } from '../../src/node/scratch.ts';
import { specOf } from '../../src/tool/index.ts';

const later = root('later', envDir('LATER_HOME'), { description: 'holds nothing yet' });
const kit = tool({ name: 'later', version: '0', description: 'x', roots: [later], commands: {} });

test('an absolute path into a root that is not there yet is taken, and one beside it is not', async t => {
  const made = scratch(undefined);
  t.after(() => made.remove());
  const shell = specOf(kit);
  assert.ok(shell !== undefined);
  const around = { ...made, env: {}, confined: made.directory };
  const call = new Located(shell, around, {}, []);
  // the directory of the root by default, `~/.later`, which no call made yet
  const directory = join(made.home, '.later');
  const [inside, beside] = await within(call, async () => [
    target(later, join(directory, 'new', 'b.txt'), 'b', true),
    target(later, join(made.home, 'beside', 'b.txt'), 'b', true),
  ]);
  // a system error below it is named relative to the directory the call has, which is not real yet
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

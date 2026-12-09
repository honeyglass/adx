// The stored data check of conformance needs the directory of the tool's package.json, which adx
// cannot find yet (packageDirectory() answers undefined). Until it can, this test opens the check in
// dist/ and hands it a directory of its own.
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { z } from 'zod';
import { stored } from '@honeyglass/adx';
import { storedFindings } from '../../dist/kit/checks.kept.js';

async function directory(t: TestContext) {
  const made = await mkdtemp(join(tmpdir(), 'adx-kept-'));
  t.after(() => rm(made, { recursive: true, force: true }));
  return made;
}

test('a stored schema must keep the fingerprint of its number; a description is no field', async t => {
  const at = await directory(t);
  const V1 = z.object({ name: z.string() });
  assert.deepEqual(await storedFindings(at, [stored('friend', 1, V1)]), []);
  const written = JSON.parse(await readFile(join(at, 'adx.stored.json'), 'utf8'));
  assert.deepEqual(Object.keys(written.friend), ['1']);
  const described = z.object({ name: z.string().describe('the short name') });
  assert.deepEqual(await storedFindings(at, [stored('friend', 1, described)]), []);
  const V2 = z.object({ name: z.string(), lang: z.string() });
  assert.deepEqual(await storedFindings(at, [stored('friend', 1, V2)]), [
    'friend: the schema changed, but its version is still 1.\nRaise it to 2 and add .from(1, ...) for the old files.',
  ]);
  const raised = stored('friend', 2, V2).migrate(1, V1, old => ({ ...old, lang: 'en' }));
  assert.deepEqual(await storedFindings(at, [raised]), []);
});

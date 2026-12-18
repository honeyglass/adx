// The kit's adxcheck in the process of the test, as an author calls it: JSON without tty, text
// with it, as run() of the kit answers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { z } from 'zod';
import { adxcheck } from '@honeyglass/adx/test';
import { answerIn } from '../utils/answer.ts';

test('adxcheck answers one JSON document without tty, and text with tty: true', async () => {
  const json = await adxcheck(['--help']);
  assert.equal(json.exitCode, 0);
  assert.equal(answerIn(json.stdout, z.object({ name: z.string() })).result?.name, 'adxcheck');
  const text = await adxcheck(['--help'], { tty: true });
  assert.equal(text.exitCode, 0);
  assert.match(text.stdout, /^ok {6}true\ncode {4}OK\n/);
});

test('a refusal of adxcheck is JSON without tty, and text with tty: true', async () => {
  const json = await adxcheck(['run']);
  assert.equal(json.exitCode, 1);
  assert.equal(answerIn(json.stdout, z.unknown()).ok, false);
  const text = await adxcheck(['run'], { tty: true });
  assert.equal(text.exitCode, 1);
  assert.match(text.stdout, /^ok {6}false\n/);
});

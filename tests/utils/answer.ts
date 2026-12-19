/**
 * The answer a program wrote to stdout, checked against the answer schema of adx.
 *
 * answerIn: the answer, typed by the answer schema and the schema of its result.
 *
 * @example const { issues } = answerIn(ran.stdout, z.unknown());
 */
import assert from 'node:assert/strict';
import { z } from 'zod';
import { trySync$ } from '@honeyglass/utils/ts';
import { LineStep } from '#command';
import { answerSchema } from '#core';

/**
 * @param stdout - what the program wrote to stdout
 * @param result - the schema of the result, z.unknown() where the test reads none of it
 * @returns the answer; a test fails when stdout holds no JSON or no answer of this schema
 */
export function answerIn<ResultSchema extends z.ZodType>(stdout: string, result: ResultSchema) {
  const json = trySync$(() => JSON.parse(stdout));
  assert.equal(json.error, null, `stdout holds no JSON: ${stdout.slice(0, 200)}`);
  const answer = answerSchema(result, LineStep).safeParse(json.data);
  assert.ok(answer.success, `stdout holds no answer of adx: ${answer.error?.message}`);
  return answer.data;
}

import assert from 'node:assert/strict';
import { z } from 'zod';
import { trySync$ } from '@honeyglass/utils/ts';
import { LineStep } from '#command';
import { answerSchema } from '#core';

export function answerIn<ResultSchema extends z.ZodType>(stdout: string, result: ResultSchema) {
  const json = trySync$(() => JSON.parse(stdout));
  assert.equal(json.error, null, `stdout holds no JSON: ${stdout.slice(0, 200)}`);
  const answer = answerSchema(result, LineStep).safeParse(json.data);
  assert.ok(answer.success, `stdout holds no answer of adx: ${answer.error?.message}`);
  return answer.data;
}

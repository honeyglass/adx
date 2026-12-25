import { trySync$ } from '@honeyglass/utils/ts';
import { z } from 'zod';
import { LineStep } from '#command';
import { answerSchema, checkedBy } from '#core';
import type { Failure } from '#core';

export const Answer = answerSchema(z.unknown(), LineStep);

export type Answer = z.output<typeof Answer>;

export const Started = z.object({ name: z.string(), skill: z.string().nullable().optional() });

export const Overview = z.object({
  commands: z.array(z.object({ command: z.string() })),
  schemas: z.array(z.object({ name: z.string() })),
  roots: z.array(
    z.object({
      root: z.string(),
      variable: z.string().optional(),
      location: z.string().optional(),
    }),
  ),
  remotes: z.array(z.object({ remote: z.string() })).default([]),
  programs: z.array(z.object({ program: z.string() })).default([]),
  codes: z.array(z.object({ code: z.string() })).default([]),
});

export const Facts = z.object({
  options: z.array(
    z.object({
      option: z.string().optional(),
      field: z.string().optional(),
      type: z.string(),
      required: z.boolean().optional(),
      repeats: z.boolean().optional(),
      lists: z.boolean().optional(),
    }),
  ),
  example: z.unknown().optional(),
  answer: z.record(z.string(), z.unknown()),
});

export type Facts = z.output<typeof Facts>;

export const isField = (
  entry: Facts['options'][number],
): entry is Facts['options'][number] & { field: string } => entry.field !== undefined;

export const Listed = z.object({
  option: z.literal('fields'),
  values: z.array(z.object({ value: z.string() })),
});

export function answerIn(stdout: string) {
  const lines = stdout.endsWith('\n') ? stdout.slice(0, -1) : stdout;
  const cut = lines.lastIndexOf('\n');
  const beside = cut === -1 ? '' : stdout.slice(0, cut + 1);
  const json = trySync$((): unknown => JSON.parse(lines.slice(cut + 1)));
  const answer = json.error === null ? Answer.safeParse(json.data) : undefined;
  return { answer: answer?.success === true ? answer.data : undefined, beside };
}

export const resultOf = <ResultSchema extends z.ZodType>(
  answer: Answer | undefined,
  schema: ResultSchema,
) => {
  const parsed = schema.safeParse(answer?.result);
  return parsed.success ? parsed.data : undefined;
};

const Fingerprints = z.record(z.string(), z.record(z.string(), z.string()));

export function fingerprintsIn(text: string | undefined) {
  const json = trySync$((): unknown => JSON.parse(text ?? '{}'));
  const parsed = Fingerprints.safeParse(json.data);
  return parsed.success ? parsed.data : {};
}

const Given = z.record(z.string(), z.unknown());

export function keysIn(text: string | undefined) {
  const json = trySync$((): unknown => JSON.parse(text ?? ''));
  const parsed = Given.safeParse(json.data);
  return parsed.success ? Object.keys(parsed.data) : [];
}

export function fieldsIn(answer: Answer | undefined) {
  return answer?.ok === true
    ? resultOf(answer, Listed)?.values.map(({ value }) => value)
    : undefined;
}

export function otherFieldsIn(result: unknown, field: string, paged: boolean) {
  const value = paged ? Given.safeParse(result).data?.items : result;
  const objects = Array.isArray(value) ? value : [value];
  const keys = objects.flatMap(object => Object.keys(Given.safeParse(object).data ?? {}));
  return [...new Set(keys)].filter(key => key !== field);
}

export function failuresIn(schema: Record<string, unknown>, answer: unknown): Failure[] {
  const read = trySync$(() => z.fromJSONSchema(schema));
  if (read.error !== null) {
    return [{ below: [], message: `its answer schema cannot be read: ${read.error.message}` }];
  }
  return checkedBy(read.data, answer, 'answer').failures;
}

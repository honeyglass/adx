/**
 * What the test kit reads of a tool's answers, which come from outside: from stdout of a call.
 *
 * Answer, answerIn: one answer of adx as the command line writes it, and the answer the last line
 * of stdout holds.
 * Started, Overview, Facts: the results of the start answer, of `schema`, and of
 * `schema <command>`, as far as the probes read them.
 * isField: whether an entry of the options of `schema <command>` is a field of the input.
 * fingerprintsIn: the fingerprints adx.stored.json holds, per kind and version.
 * keysIn: the fields a --input value of a named command gives.
 * Listed, fieldsIn, otherFieldsIn: the fields `--fields` alone lists, and the keys a result cut
 * by `--fields` holds beside the field it names.
 * failuresIn: each place where an answer fails the answer schema its command shows.
 *
 * This is the one file of kit/ that calls Zod. A text that holds no answer of this schema is
 * no answer, and the probe that called says so.
 *
 * @example const answer = answerIn(called.stdout);
 */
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

/** An entry of the options is a field of the input when it names one. */
export const isField = (
  entry: Facts['options'][number],
): entry is Facts['options'][number] & { field: string } => entry.field !== undefined;

export const Listed = z.object({
  option: z.literal('fields'),
  values: z.array(z.object({ value: z.string() })),
});

/**
 * @param stdout - what a call wrote to stdout
 * @returns the answer of its last line, and what stands before that line
 */
export function answerIn(stdout: string) {
  const lines = stdout.endsWith('\n') ? stdout.slice(0, -1) : stdout;
  const cut = lines.lastIndexOf('\n');
  const beside = cut === -1 ? '' : stdout.slice(0, cut + 1);
  const json = trySync$((): unknown => JSON.parse(lines.slice(cut + 1)));
  const answer = json.error === null ? Answer.safeParse(json.data) : undefined;
  return { answer: answer?.success === true ? answer.data : undefined, beside };
}

/** @returns the result parsed by the schema, or undefined for one of another shape */
export const resultOf = <ResultSchema extends z.ZodType>(
  answer: Answer | undefined,
  schema: ResultSchema,
) => {
  const parsed = schema.safeParse(answer?.result);
  return parsed.success ? parsed.data : undefined;
};

const Fingerprints = z.record(z.string(), z.record(z.string(), z.string()));

/**
 * A file that holds no table of fingerprints counts as none, and the kit writes it anew.
 *
 * @param text - the text of adx.stored.json, or undefined when there is none
 * @returns the fingerprint of each version, per kind
 */
export function fingerprintsIn(text: string | undefined) {
  const json = trySync$((): unknown => JSON.parse(text ?? '{}'));
  const parsed = Fingerprints.safeParse(json.data);
  return parsed.success ? parsed.data : {};
}

const Given = z.record(z.string(), z.unknown());

/** @returns the keys of the object a --input value holds, none for any other text */
export function keysIn(text: string | undefined) {
  const json = trySync$((): unknown => JSON.parse(text ?? ''));
  const parsed = Given.safeParse(json.data);
  return parsed.success ? Object.keys(parsed.data) : [];
}

/** @returns the fields `--fields` alone lists, or undefined for an answer that is no such list */
export function fieldsIn(answer: Answer | undefined) {
  return answer?.ok === true
    ? resultOf(answer, Listed)?.values.map(({ value }) => value)
    : undefined;
}

/**
 * The objects are the items of a page, the entries of an array, or the result itself, so the
 * `nextCursor` and `total` of a page are never a key beside the field.
 *
 * @param result - the result of an answer cut by `--fields`
 * @param field - the field `--fields` named
 * @param paged - whether the result is a page of a list
 * @returns each key of the objects that is not the field, once, in the order met; none for a
 * result that holds no object
 */
export function otherFieldsIn(result: unknown, field: string, paged: boolean) {
  const value = paged ? Given.safeParse(result).data?.items : result;
  const objects = Array.isArray(value) ? value : [value];
  const keys = objects.flatMap(object => Object.keys(Given.safeParse(object).data ?? {}));
  return [...new Set(keys)].filter(key => key !== field);
}

/**
 * The answer schema comes from the tool under test, so one z.fromJSONSchema cannot read is one
 * failure at the top, never a crash of the probe. A key the schema does not declare is worded as
 * the kit's own: `answer declares no field <key>`.
 *
 * @param schema - the JSON Schema of the answer, as `schema <command>` shows it
 * @param answer - one answer of the command
 * @returns each place where the answer fails the schema, or one at the top for a schema that
 * cannot be read
 */
export function failuresIn(schema: Record<string, unknown>, answer: unknown): Failure[] {
  const read = trySync$(() => z.fromJSONSchema(schema));
  if (read.error !== null) {
    return [{ below: [], message: `its answer schema cannot be read: ${read.error.message}` }];
  }
  return checkedBy(read.data, answer, 'answer').failures;
}

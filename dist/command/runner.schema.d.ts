/**
 * What adx reads of a command's Zod schemas: its fields as options, and its input checked.
 *
 * inputOf: the schema of a command with the global fields it takes, first.
 * sharedWithGlobal: the fields of a command the global input would replace.
 * fieldsOf, FieldOf: each field, the option it becomes and the type of its value.
 * parsedBy: the input checked against the schema, or its INVALID_INPUT and NOT_IN_LIST issues.
 * knownOf: the fields a call gave, checked, for a source that gets the input as far as known.
 * enumValuesOf: the values of an enum field, which lists them as a source does.
 * acceptsValue: whether one field of the schema takes a value, for a field a step carries.
 * answerFieldsOf: the fields of an answer that `output` declares, for --fields.
 * resultOf, listingOf: the result an answer may hold, with the keys --fields may cut optional,
 * and the page of a list around its item.
 * checkedResult: the result of a handler parsed by its declared schema, or each place it fails.
 * optionsIn: the options of adx a call without a command line gives as fields of its input.
 *
 * Of command/, only this file imports Zod; types.ts and kinds.ts name a schema by core's names.
 * It decides what Zod leaves open: which option a field becomes, by an allow-list of types, that
 * the global fields come first, that an unknown key or a line break stands before Zod's own
 * issues, and that a value an enum does not list is NOT_IN_LIST.
 *
 * @example const parsed = parsedBy(inputOf(spec, global), { name: 'Ada' });
 */
import { z } from 'zod';
import type { Failure, Issue, OptionType } from '#core';
import type { PossibleValue } from '#core';
import type { Kind } from './runner.ts';
import type { Obj, Spec } from './types.ts';
export type FieldOf = {
    field: string;
    type: OptionType;
    repeats: boolean;
    required: boolean;
    description?: string;
    default?: unknown;
};
/**
 * The global fields stand first, as in a step line, so adx checks their values first, and a
 * source of an own field gets them checked. The own input keeps its checks and the way it takes
 * other keys. A field of both stays the global one, which the tool refuses at startup.
 *
 * @param spec - the spec of the command
 * @param global - the global input of the tool the command was made for, if any
 * @returns each global field it takes, optional where it says so, then its own input
 */
export declare function inputOf(spec: Spec, global: Obj | undefined): Obj;
/** @returns each field of the command's own input that the global input it takes also has */
export declare function sharedWithGlobal(spec: Spec, global: Obj | undefined): string[];
/** @returns each field of the schema in its order, with the type of its option */
export declare function fieldsOf(schema: Obj): FieldOf[];
/**
 * A key the schema does not name is refused at any depth, never dropped, and so is a line break
 * in a plain string.
 *
 * One INVALID_INPUT issue stands per problem, placed in the schema, and one NOT_IN_LIST issue per
 * value an enum field does not list.
 *
 * @param schema - the input schema of the command
 * @param value - the input of the call
 * @returns the checked input, or the issues: first each unknown key, then Zod's own
 */
export declare function parsedBy(schema: Obj, value: unknown): {
    data: Record<string, unknown>;
    issues: never[];
} | {
    data: null;
    issues: Issue<string>[];
};
/**
 * Each field is checked by its own schema, so a rule across fields, which needs them all, waits
 * for the whole input. A field the schema does not name is left out: the call refuses it once
 * its schema runs. A key below a field that the field does not name fails the field.
 *
 * @param schema - the input schema of the command
 * @param given - the fields a call gave, or would hold
 * @returns the fields that pass their schema, checked, with the defaults of those left out, and
 * the issues of the fields that fail
 */
export declare function knownOf(schema: Obj, given: Readonly<Record<string, unknown>>): {
    data: Record<string, unknown>;
    issues: Issue<string>[];
};
/**
 * @param schema - the input schema of the command
 * @param field - a field the schema may not name
 * @returns the values of an enum field, or of a field that holds a list of an enum; else undefined
 */
export declare function enumValuesOf(schema: Obj, field: string): PossibleValue[] | undefined;
/**
 * @param schema - the input schema of the command
 * @param field - the field, which the schema may not name
 * @param value - the value as a caller writes it
 * @returns true when the schema names the field and its schema takes the value
 */
export declare function acceptsValue(schema: Obj, field: string, value: unknown): boolean;
/**
 * An allow-list: only a layer that keeps the form of the value is looked through, and an array
 * to its element. Behind any other, such as a pipe, a transform or a kind nobody listed, the value
 * may take another form, so it has no fields to cut. A transform on a field changes nothing: the
 * object stands, and its keys are cut.
 *
 * @param output - the schema of the answer of a read
 * @returns the fields of an object answer, or of each item of a list answer, with their texts
 */
export declare function answerFieldsOf(output: z.core.$ZodType): PossibleValue[];
/**
 * --fields and the outline of a list cut keys away, so each key of an object the result holds is
 * optional. A read is cut exactly where answerFieldsOf finds the fields --fields offers, at the
 * result or at the element of an array; where it finds none, `output` stands whole. Of the layers
 * around the result and the element only optional and nullable come back, since readonly,
 * default, prefault and catch add no value to an output; each description stays. A dry run lacks
 * what `apply` adds, so the keys of `applied` are optional beside those of `output`.
 *
 * @param spec - the spec of the command
 * @param kind - its kind
 * @returns the schema of the result an answer of the command may hold; any value for a read
 * without `output`, and for an effect that declares not what each of its runs answers
 */
export declare function resultOf(spec: Spec, kind: Kind): z.ZodType;
/**
 * A key the schema does not declare is a failure, at any depth: a loose object drops it, which
 * unknownKeysIn names, and a strict one reports it as unrecognized_keys, never both. The words of
 * the failure are the result's own, so they name the property that declares the schema.
 *
 * @param schema - the declared schema: output, the listing of an item, or applied
 * @param value - what the handler answered
 * @param property - the property of the spec that declares the schema
 * @returns the value as the schema parsed it, with a default or a transform applied, and each
 * place where the value fails it
 * @throws a bug refusal, DECLARATION, for a kind of schema the walk does not know
 */
export declare function checkedResult(schema: z.core.$ZodType, value: unknown, property: 'output' | 'item' | 'applied'): {
    data: unknown;
    failures: Failure[];
};
/**
 * @param item - the schema of one item of a list
 * @returns the schema of one page of the list
 */
export declare function listingOf(item: Obj): Obj;
/**
 * A field of adx is read only as an own property, and the input keeps every other key as it
 * came, so `__proto__` stays a key its schema refuses. A field holding undefined was given, and
 * fails: no field of adx is optional by its value, and `fields` names at least one field, since
 * a call without a command line has no listing of them.
 *
 * @param given - the input of the call, with the options of adx as fields
 * @param taken - the options the command is given, without the dashes, and the roots a call
 * can move
 * @returns the input without them, the options, the directory of each root, and an INVALID_INPUT
 * issue at each field of adx whose value is wrong
 */
export declare function optionsIn(given: Readonly<Record<string, unknown>>, taken: {
    options: readonly string[];
    roots: readonly string[];
}): {
    input: Record<string, unknown>;
    options: {
        dryRun?: boolean;
        replace?: boolean;
        page?: string;
        fields?: string[];
    };
    directories: Record<string, string>;
    issues: Issue[];
};

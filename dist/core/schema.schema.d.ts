/**
 * What adx reads of a Zod schema in more than one feature: its layers, its parts, and its failures.
 *
 * layersOf, baseOf, schemasIn, schemasAlong, keysOf: a schema's layers and the innermost one, the
 * schemas it holds, those a path passes inside it, and the keys an object of it names.
 * Failure, failuresOf, nearestIssues, unknownKeysIn: one issue of a parse, for a union the issues
 * of the option with the fewest, and each key an object of the schema drops, as the places and
 * messages of INVALID_INPUT issues.
 * checkedBy: a value parsed by a schema, or each place it fails, a key the schema does not declare
 * in the words of the property that declares it.
 * MULTILINE, brokenLinesIn, ID, isId: the marks of multiline() and id(), each plain string of a
 * value that holds a line break or another control character, and whether a field is an id().
 * unknownKindsIn: each place of a schema whose kind the walks cannot look into.
 * isObject: whether a schema is a z.object() itself, with no layer around it.
 * takesOtherKeys: whether an object takes keys it does not name, loose or with a catchall.
 *
 * The input check of a command and check() of a handler both answer INVALID_INPUT, so both say it
 * alike. Zod drops a key an object does not name; adx refuses it, at any depth (rule 15). A kind
 * of schema the walks cannot look into, such as a map or a custom check, is a DECLARATION error,
 * never let through: at startup by unknownKindsIn, and where a value reaches it, as the last
 * line. Of core/, only this file, answer.schema.ts and files.schema.ts call Zod; command.schema.ts
 * names its types for the rest of adx.
 *
 * @example const failures = [...unknownKeysIn(schema, value), ...parsed.error.issues.flatMap(failuresOf)];
 */
import { z } from 'zod';
import type { Obj, Schema } from './command.schema.ts';
type Part = string | number;
export type Failure = {
    below: Part[];
    message: string;
};
/** @returns the schema and every schema it wraps, the outermost first */
export declare function layersOf(schema: z.core.$ZodType): z.core.$ZodType[];
/** @returns the innermost schema, the one that checks the value */
export declare const baseOf: (schema: z.core.$ZodType) => z.core.$ZodType;
/**
 * Every schema a path passes inside a schema, for the schema an INVALID_INPUT issue lies in.
 *
 * @param root - the schema the path starts in, which is not among the answer
 * @param value - the value it checked
 * @param below - the keys and indexes inside it
 * @returns the schemas each part of the path passes, each with the schemas it wraps, and those
 * the root wraps; the walk ends at a part no schema can tell
 */
export declare function schemasAlong(root: object, value: unknown, below: readonly Part[]): object[];
/**
 * A strict object names its unknown keys in one issue; each becomes a failure at its own place.
 * A union no option of which takes the value fails at each place of its nearest option.
 *
 * @param issue - one issue of a failed parse
 * @returns each place below the parsed value that failed, with its message
 */
export declare function failuresOf(issue: z.core.$ZodIssue): Failure[];
/**
 * A key the schema does not declare is a failure, at any depth: a loose object drops it, which
 * unknownKeysIn names, and a strict one reports it as unrecognized_keys, never both. Its words
 * name the property that declares the schema, such as output or answer; every other issue keeps
 * the words of failuresOf.
 *
 * @param schema - the declared schema of the value
 * @param value - the value to check, such as the result of a handler
 * @param property - the word the failure of an undeclared key names, such as output or answer
 * @returns the value as the schema parsed it, with a default or a transform applied, and each
 * place where the value fails it
 * @throws a bug refusal, DECLARATION, for a kind of schema the walk does not know
 */
export declare function checkedBy(schema: z.core.$ZodType, value: unknown, property: string): {
    data: unknown;
    failures: Failure[];
};
/**
 * A union no option of which takes the value says only that; the option that fails with the
 * fewest issues says where.
 *
 * @param issue - one issue of a failed parse
 * @returns the issue alone, or for a union each issue of its nearest option, at its place
 */
export declare function nearestIssues(issue: z.core.$ZodIssue): z.core.$ZodIssue[];
/**
 * A strict object is left out: Zod refuses its unknown keys itself.
 *
 * An object that declares its other keys, loose or with a catchall, and a record keep them. A
 * union takes the first option that passes the value, a discriminated union the one its key
 * names, a lazy schema the one it makes, an intersection both sides, and a preprocess the schema
 * after it, with the value it makes.
 *
 * @param schema - the schema of the value
 * @param value - the value as the caller gave it
 * @param below - the place of the value inside the one the walk began at
 * @returns one failure per key an object drops, at its place below the value
 * @throws a bug refusal, DECLARATION, for a kind of schema the walk does not know
 */
export declare function unknownKeysIn(schema: z.core.$ZodType, value: unknown, below?: Part[]): Failure[];
/**
 * The keys an object of the schema names, such as those of a stored format.
 *
 * @returns the keys the object the schema checks names; none for a schema of no object
 */
export declare function keysOf(schema: z.core.$ZodType): string[];
/** The check multiline() carries: it lets line breaks and tabs through, and no other control. */
export declare const MULTILINE: z.core.$ZodCheck<string>;
/** The check id() carries: an allow-list, since a character not named, such as `.` or `/`, can lead out of a directory. */
export declare const ID: z.core.$ZodCheckRegex;
/**
 * Whether a field's schema is an id(), for the start checks.
 *
 * The check stays in the schema through .describe(), .optional() and further checks, and the walk
 * goes through every wrapper, the element of a list, each option of a union and a lazy schema,
 * so it marks the field however the author wrote it. A lazy schema that names itself ends.
 *
 * @returns whether the schema holds a string made by id() as its value, or as an item of it
 */
export declare function isId(schema: z.core.$ZodType, seen?: Set<z.core.$ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>): boolean;
/**
 * Only the object itself counts, since its shape is read: an object inside .optional() or another
 * layer has none.
 *
 * @param schema - a schema an author declared
 * @returns whether the schema is a z.object()
 */
export declare const isObject: (schema: Schema) => schema is Obj;
/**
 * Only the top of the object counts: a loose object inside one of its fields is that field's own.
 * A strict object has the catchall never, and a plain one none; both take no other key.
 *
 * @param schema - an object an author declared
 * @returns whether the object takes keys it does not name, as z.looseObject() and .catchall() do
 */
export declare function takesOtherKeys(schema: Obj): boolean;
/**
 * Each plain string of a value that holds a line break or another control character.
 *
 * A plain `z.string()` takes one visible line, so adx refuses a line break or another control
 * character in it, at any depth; `multiline()` carries the mark that lets line breaks and tabs
 * through. The walk takes a union, a lazy schema, an intersection and a preprocess as
 * unknownKeysIn does.
 *
 * @param schema - the schema of the value
 * @param value - the value as the caller gave it
 * @param below - the place of the value inside the one the walk began at
 * @returns one failure per string of a plain z.string() that does not keep to one line
 * @throws a bug refusal, DECLARATION, for a kind of schema the walk does not know
 */
export declare function brokenLinesIn(schema: z.core.$ZodType, value: unknown, below?: Part[]): Failure[];
/**
 * The start check of the walks: the schema itself, so a kind they do not know shows before any
 * value reaches it. A schema that names itself is walked once.
 *
 * @returns each place of the schema whose kind the walks do not know, with the kind
 */
export declare function unknownKindsIn(schema: z.core.$ZodType, below?: Part[], seen?: Set<z.core.$ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>): {
    below: Part[];
    kind: string;
}[];
/**
 * For a start check of a schema adx made, such as a path field without its label: every layer,
 * both sides of a pipe and each part, at its place. A schema that names itself is walked once.
 *
 * @returns each schema the schema holds, itself first, with the keys and indexes it stands at
 */
export declare function schemasIn(schema: z.core.$ZodType, below?: Part[], seen?: Set<z.core.$ZodType<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>>): {
    below: Part[];
    schema: z.core.$ZodType;
}[];
export {};

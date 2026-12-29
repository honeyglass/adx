import { z } from 'zod';
import { baseOf, brokenLinesIn, failuresOf, invalidInput, isObject, isRecord, layersOf, notInListAt, unknownKeysIn, withSchemaPlace, } from '#core';
import { optionName } from "./argv.js";
const EMPTY = z.object({});
export function inputOf(spec, global) {
    const own = spec.input ?? EMPTY;
    if (global === undefined || spec.global === false)
        return own;
    const taken = Object.entries(global.shape).map(([field, schema]) => {
        return [field, isOptionalIn(spec.global, field) ? z.optional(schema) : schema];
    });
    const rest = Object.entries(own.shape).filter(([field]) => Object.hasOwn(global.shape, field) === false);
    return z.clone(own, { ...own._zod.def, shape: Object.fromEntries([...taken, ...rest]) });
}
export function sharedWithGlobal(spec, global) {
    if (global === undefined || spec.global === false || spec.input === undefined)
        return [];
    return Object.keys(spec.input.shape).filter(field => Object.hasOwn(global.shape, field));
}
const isOptionalIn = (use, field) => typeof use === 'object' &&
    use !== null &&
    Object.getOwnPropertyDescriptor(use, field)?.value === 'optional';
export function fieldsOf(schema) {
    return Object.entries(schema.shape).map(([field, value]) => fieldOf(field, value));
}
function fieldOf(field, schema) {
    const layers = layersOf(schema);
    const description = layers.map(layer => z.globalRegistry.get(layer)?.description).find(Boolean);
    const defaulted = layers.find(layer => layer instanceof z.ZodDefault);
    return {
        field,
        ...optionOf(baseOf(schema)),
        required: schema._zod.optin === undefined,
        ...(description === undefined ? {} : { description }),
        ...(defaulted === undefined ? {} : { default: defaulted.def.defaultValue }),
    };
}
function optionOf(base) {
    if (base instanceof z.ZodArray === false)
        return { type: typeOf(base), repeats: false };
    const type = typeOf(baseOf(base.element));
    if (type === 'string' || type === 'number')
        return { type, repeats: true };
    return { type: 'json', repeats: false };
}
function typeOf(base) {
    switch (base._zod.def.type) {
        case 'boolean':
            return 'boolean';
        case 'number':
            return 'number';
        case 'string':
        case 'enum':
        case 'literal':
        case 'template_literal':
            return 'string';
        default:
            return 'json';
    }
}
export function parsedBy(schema, value) {
    const parsed = z.safeParse(schema, value);
    const unnamed = [...unknownKeysIn(schema, value), ...brokenLinesIn(schema, value)].map(failure => placedIn(schema, value, failure));
    if (parsed.success && unnamed.length === 0)
        return { data: parsed.data, issues: [] };
    const failed = parsed.success
        ? []
        : parsed.error.issues.flatMap(i => zodIssues(schema, i, value));
    return { data: null, issues: [...unnamed, ...failed] };
}
export function knownOf(schema, given) {
    const data = {};
    const issues = [];
    for (const [field, shape] of Object.entries(schema.shape)) {
        const present = Object.hasOwn(given, field);
        const parsed = z.safeParse(shape, present ? given[field] : undefined);
        const unnamed = present
            ? [
                ...unknownKeysIn(shape, given[field], [field]),
                ...brokenLinesIn(shape, given[field], [field]),
            ]
            : [];
        issues.push(...unnamed.map(failure => placedIn(schema, given, failure)));
        if (parsed.success && unnamed.length === 0 && parsed.data !== undefined) {
            data[field] = parsed.data;
        }
        if (parsed.success || present === false)
            continue;
        const placed = parsed.error.issues.map(issue => ({ ...issue, path: [field, ...issue.path] }));
        issues.push(...placed.flatMap(issue => zodIssues(schema, issue, given)));
    }
    return { data, issues };
}
export function enumValuesOf(schema, field) {
    const shape = Object.hasOwn(schema.shape, field) ? schema.shape[field] : undefined;
    if (shape === undefined)
        return undefined;
    const base = baseOf(shape);
    const item = base instanceof z.ZodArray ? baseOf(base.element) : base;
    if (item instanceof z.ZodEnum === false)
        return undefined;
    return item.options.map(option => ({ value: `${option}` }));
}
function zodIssues(schema, issue, value) {
    const listed = listedPath(schema, issue.path);
    if (issue.code === 'invalid_value' && listed !== undefined) {
        return [notInListAt(listed, valueAt(value, listed))];
    }
    return failuresOf(issue).map(failure => placedIn(schema, value, failure));
}
const placedIn = (schema, value, { below, message }) => withSchemaPlace(schemaIssue(below, message), { root: schema, value, below });
function listedPath(schema, path) {
    const [field, index, ...below] = path;
    if (typeof field !== 'string' || below.length > 0)
        return undefined;
    if (index !== undefined && typeof index !== 'number')
        return undefined;
    if (enumValuesOf(schema, field) === undefined)
        return undefined;
    return index === undefined ? [field] : [field, index];
}
function valueAt(value, path) {
    return path.reduce((part, key) => (typeof part === 'object' && part !== null ? Reflect.get(part, key) : undefined), value);
}
function schemaIssue(path, message) {
    const [field, ...below] = path;
    return typeof field === 'string'
        ? invalidInput.at([field, ...below], message)
        : invalidInput.issue(message);
}
export function acceptsValue(schema, field, value) {
    const shape = Object.hasOwn(schema.shape, field) ? schema.shape[field] : undefined;
    if (shape === undefined || brokenLinesIn(shape, value).length > 0)
        return false;
    return z.safeParse(shape, value).success;
}
export function answerFieldsOf(output) {
    const layers = outputLayersOf(output);
    const base = layers.at(-1);
    const along = base instanceof z.ZodArray ? [...layers, ...outputLayersOf(base.element)] : layers;
    const item = along.at(-1);
    if (item instanceof z.ZodObject === false)
        return [];
    return fieldsOf(item).map(({ field, description }) => ({
        value: field,
        ...(description === undefined ? {} : { description }),
    }));
}
export function resultOf(spec, kind) {
    if (kind === 'list' && spec.item !== undefined) {
        return listingOf(z.union([spec.item, partialOf(spec.item)]));
    }
    if (kind === 'effect' && spec.apply === undefined)
        return spec.plan?.output ?? z.never();
    if (kind === 'effect') {
        const output = spec.plan?.output;
        const added = spec.apply?.output;
        if (output === undefined ||
            isObject(output) === false ||
            added === undefined ||
            isObject(added) === false) {
            return z.never();
        }
        const shape = { ...output.shape, ...partialOf(added).shape };
        return withMetaOf(z.clone(output, { ...output._zod.def, shape }), output);
    }
    const output = kind === 'read' ? spec.output : undefined;
    if (output === undefined)
        return z.never();
    if (answerFieldsOf(output).length === 0)
        return output;
    const layers = outputLayersOf(output);
    const base = layers.at(-1);
    const along = base instanceof z.ZodArray ? [...layers, ...outputLayersOf(base.element)] : layers;
    const object = along.at(-1);
    if (object instanceof z.ZodObject === false)
        return output;
    return along.slice(0, -1).reduceRight((inner, layer) => {
        const kept = layer instanceof z.ZodArray
            ? z.clone(layer, { ...layer._zod.def, element: inner })
            : layer instanceof z.ZodOptional
                ? z.optional(inner)
                : layer instanceof z.ZodNullable
                    ? z.nullable(inner)
                    : inner;
        return withMetaOf(kept, layer);
    }, z.union([object, partialOf(object)]));
}
export function listingOf(item) {
    return z.strictObject({
        items: z.array(item),
        nextCursor: z.string().optional(),
        total: z.number().optional(),
    });
}
function outputLayersOf(schema) {
    const inner = outputInnerOf(schema);
    return inner === undefined ? [schema] : [schema, ...outputLayersOf(inner)];
}
function outputInnerOf(schema) {
    if (schema instanceof z.ZodOptional ||
        schema instanceof z.ZodNullable ||
        schema instanceof z.ZodReadonly ||
        schema instanceof z.ZodDefault ||
        schema instanceof z.ZodPrefault ||
        schema instanceof z.ZodCatch ||
        schema instanceof z.ZodNonOptional) {
        return schema.unwrap();
    }
    return schema instanceof z.ZodPipe ? schema.out : undefined;
}
function partialOf(object) {
    const shape = Object.entries(object.shape).map(([key, schema]) => [key, z.optional(schema)]);
    return withMetaOf(z.clone(object, { ...object._zod.def, shape: Object.fromEntries(shape) }), object);
}
function withMetaOf(schema, source) {
    const { id, ...meta } = z.globalRegistry.get(source) ?? {};
    if (Object.keys(meta).length === 0)
        return schema;
    const copy = z.clone(schema);
    z.globalRegistry.add(copy, meta);
    return copy;
}
export function optionsIn(given, taken) {
    if (isRecord(given) === false)
        return { input: given, options: {}, directories: {}, issues: [] };
    const schema = z.object({
        dryRun: z.boolean().exactOptional(),
        replace: z.boolean().exactOptional(),
        cursor: z.string().exactOptional(),
        fields: z.array(z.string()).min(1).exactOptional(),
    });
    const keys = Object.keys(schema.shape).filter(key => taken.options.includes(optionName(key)));
    const names = [...keys, ...taken.roots];
    const input = Object.fromEntries(Object.entries(given).filter(([key]) => names.includes(key) === false));
    const picked = names.filter(name => Object.hasOwn(given, name)).map(name => [name, given[name]]);
    const parsed = schema.catchall(z.string()).safeParse(Object.fromEntries(picked));
    if (parsed.success === false) {
        const issues = parsed.error.issues
            .flatMap(failuresOf)
            .map(({ below, message }) => invalidInput.at([String(below[0])], message));
        return { input, options: {}, directories: {}, issues };
    }
    const { dryRun, replace, cursor, fields, ...directories } = parsed.data;
    return { input, options: { dryRun, replace, cursor, fields }, directories, issues: [] };
}

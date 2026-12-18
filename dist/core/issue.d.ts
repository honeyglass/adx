/**
 * One issue of a refusal: a code at a field, at a place below it, or at no field.
 *
 * Path: the place of an issue, a field first.
 * Issue, Parts: what a code raises, and what it holds beside its code and path.
 * withNext, withSteps, stepsOf: the issue with a step, unless it names one of its own, the issue
 * with other steps in place of its own, and its steps.
 * withHint, asBug: the issue with a hint of its own in place of its code's, and as a bug.
 * atField: the issue at a place of the input, once the field that named it is known.
 * atRoot, rootOf, inDirectory: the issue at a root, the root it stands at, and its message ended
 * with the directory of that root.
 * raisedFrom, raisedBy: a copy of an issue a source refused with, marked with its field.
 * SchemaPlace, placed, placeOf: where an INVALID_INPUT issue stands in the schema that failed.
 * partsOf: what the issue holds beside its code and path, for the answer that writes it.
 *
 * The parts stay in a table beside the issue, not in private fields: an Issue then has only the
 * members an author reads, and no part shows in its type.
 *
 * @example const issue = new Issue('INVALID_INPUT', ['name'], { action: 'fix', message, hint });
 */
import type { Root } from './files.ts';
import type { Action } from './answer.action.ts';
import type { Step } from './step.ts';
export type Path<P extends string> = readonly [P, ...(string | number)[]];
/**
 * Where an INVALID_INPUT issue stands in the schema that failed, so the tool that answers it can
 * name the schema the part lies in: `root` is that schema, `value` what it checked, which picks the
 * option of a union, `below` the path inside it, and `named` the schema check() names for the root.
 */
export type SchemaPlace = {
    root: object;
    value: unknown;
    below: readonly (string | number)[];
    named?: object;
};
export type Parts = {
    action: Action;
    message: string;
    hint: string;
    /** The steps the issue names, in the order they were given. */
    steps?: readonly Step[];
    place?: SchemaPlace;
    /** The field whose source refused with the issue, set only on a copy made for that refusal. */
    raisedBy?: string;
    /** The root the issue stands at; its path is the name of the root. */
    root?: Root;
};
export declare class Issue<P extends string = string> {
    readonly code: string;
    /** Absent, not undefined, on an issue at no field, so the answer has no path. */
    readonly path?: Path<P>;
    constructor(code?: string, path?: Path<P>, parts?: Parts);
    /** One step, behind those the issue already names. */
    next(step: Step): Issue<P>;
}
/**
 * A step the issue already names, such as the list call of its field, says more than one
 * adx names for every issue, so it stays.
 *
 * @param issue - an issue of a refusal
 * @param step - the step it gets when it names none
 * @returns the issue with a step
 */
export declare const withNext: (issue: Issue, step: Step) => Issue<string>;
/**
 * For an issue whose steps depend on the call, such as one to the tool alone, which carries the
 * directories the call moved.
 *
 * @param issue - an issue of a refusal
 * @param steps - the steps it names in place of its own
 * @returns the issue with those steps
 */
export declare const withSteps: <P extends string>(issue: Issue<P>, steps: readonly Step[]) => Issue<P>;
/**
 * For an issue whose next move depends on the call, such as a field to give first.
 *
 * @param issue - an issue of a refusal
 * @param hint - what the agent does next
 * @returns the issue with that hint
 */
export declare const withHint: (issue: Issue, hint: string) => Issue<string>;
/**
 * For an issue no call can fix, such as one of a file the tool ships.
 *
 * @param issue - an issue of a refusal
 * @param hint - what the agent does next
 * @returns the issue with action bug, with that hint
 */
export declare const asBug: (issue: Issue, hint: string) => Issue<string>;
/**
 * For an issue of a value that came from a field, such as a file whose path the input named.
 *
 * An issue at a root leaves the root behind, so its message does not end with the directory of a
 * root it no longer stands at.
 *
 * @param issue - an issue at no field, at a root, or at a place it is moved from
 * @param path - the field, and the place below it
 * @returns the issue at that place
 */
export declare function atField<const P extends string>(issue: Issue, path: Path<P>): Issue<P>;
/**
 * A handler gets no path of a root, so the issue holds the root, and the call ends its message
 * with the directory of the root where the answer is written.
 *
 * @param issue - an issue, such as the one of a directory no field names
 * @param root - the root it concerns
 * @returns the issue at the name of the root
 */
export declare const atRoot: (issue: Issue, root: Root) => Issue;
/** @returns the root the issue stands at, or undefined for one at a field or at none */
export declare const rootOf: (issue: Issue) => Root<boolean> | undefined;
/**
 * @param issue - an issue at a root
 * @param directory - the directory of the root in the call, as the message shows it
 * @returns the issue with the directory at the end of its message
 */
export declare const inDirectory: (issue: Issue, directory: string) => Issue<string>;
/**
 * The tool names the command of such an issue, since only it knows its schemas.
 *
 * @param issue - an INVALID_INPUT issue
 * @param place - where it stands in the schema that failed
 * @returns the issue with its place
 */
export declare const placed: <P extends string>(issue: Issue<P>, place: SchemaPlace) => Issue<P>;
/**
 * The mark stands on a copy made for the one refusal of the source, never on the issue the author
 * made: the same object raised by a handler, or in another call, keeps the list of its field.
 *
 * @param issue - an issue the source of a field refused with
 * @param field - the field whose source it is
 * @returns a copy of the issue with the same code, path and parts, marked with the field
 */
export declare const raisedFrom: <P extends string>(issue: Issue<P>, field: string) => Issue<P>;
/** @returns the field whose source raised the issue, or undefined for one no source raised */
export declare const raisedBy: (issue: Issue) => string | undefined;
/** @returns where an INVALID_INPUT issue stands in the schema that failed, else undefined */
export declare const placeOf: (issue: Issue) => SchemaPlace | undefined;
/** @returns the steps the issue names, in the order they were given, which the answer writes out */
export declare const stepsOf: (issue: Issue) => readonly Step[];
/** The action of the code that raised the issue. */
export declare const actionOfIssue: (issue: Issue) => Action;
/** @returns the parts of the issue; an object of the shape of an Issue that no constructor made has none */
export declare const partsOf: (issue: Issue) => Parts;

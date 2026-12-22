/**
 * One issue of a refusal: a code at a field, at a place below it, or at no field.
 *
 * Issue, Parts, partsOf, actionOfIssue: what a code raises, what it holds beside its code and
 * path, and its action.
 * Path, isPath, isPlace, unplaced: the place of an issue, a field first, whether a value is one
 * or any place `at` takes, and the DECLARATION in place of an issue placed at none.
 * withNext, withSteps, stepsOf: the issue with a step it lacks, with others, and its steps.
 * withValues, valuesOf: the issue with the values of its field, and those values.
 * withHint, asBug: the issue with a hint of its own in place of its code's, and as a bug.
 * rootOf, inDirectory: the root the issue stands at, and its message with that root's directory.
 * raisedFrom, raisedBy: a copy of an issue a source refused with, marked with its field.
 * SchemaPlace, withSchemaPlace, schemaPlaceOf: where an INVALID_INPUT issue stands in its schema.
 *
 * The parts stay in a table beside the issue, not in private fields: an Issue then has only the
 * members an author reads, and no part shows in its type.
 *
 * @example const issue = new Issue('INVALID_INPUT', ['name'], { action: 'fix', message, hint });
 */
import type { Root } from './files.ts';
import type { Action } from './answer.action.ts';
import type { PossibleValue } from './answer.schema.ts';
import type { Step } from './step.ts';
import { DECLARATION_FACTS, UNRAISED_PARTS, VALUES_LIMIT } from './limits.ts';

export type Path<At extends string> = readonly [At, ...(string | number)[]];

/** A root is the one object `at` takes that is no list. */
export const isPath = (place: string | Path<string> | Root): place is Path<string> =>
  Array.isArray(place);

/**
 * A tool without types may pass `at` any value. A path is a list with a field first, then keys and
 * indexes; a root is an object with a name, the one part `at` reads of it. Whether the tool lists
 * the root is checked where the answer is written.
 *
 * @param value - what a call of `at` got for its place
 * @returns whether it is a field, a path below a field, or a root
 */
export function isPlace(value: unknown): value is string | Path<string> | Root {
  if (typeof value === 'string') return true;
  if (Array.isArray(value)) {
    const [field, ...below] = value;
    return (
      typeof field === 'string' && below.every(part => ['string', 'number'].includes(typeof part))
    );
  }
  return (
    typeof value === 'object' && value !== null && 'name' in value && typeof value.name === 'string'
  );
}

/**
 * The DECLARATION in place of an issue that a tool without types placed at no field, path or root.
 * It stands at no place, as one raised without a message does: it speaks of the tool's
 * declaration, not of the input, and nothing throws where the issue is made.
 *
 * @param code - the code of the issue that was placed
 * @returns the DECLARATION issue at no place
 */
export function unplaced(code: string) {
  const { action, hint } = DECLARATION_FACTS;
  const message = `an issue of the code ${code} was placed at no field, path or root`;
  return new Issue<never>(DECLARATION_FACTS.code, undefined, { action, message, hint });
}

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
  schemaPlace?: SchemaPlace;
  /** The field whose source refused with the issue, set only on a copy made for that refusal. */
  raisedBy?: string;
  /** The root the issue stands at; its path is the name of the root. */
  root?: Root;
};

// What only adx gives an issue stands under a key this file keeps: the values of its field.
// It is no member of Parts, so no argument of the constructor reaches it, with types or without,
// and no declaration shows it; a copy of the parts keeps it.
const namedValues = Symbol('values');
type Kept = Parts & { readonly [namedValues]?: readonly PossibleValue[] };
const partsByIssue = new WeakMap<Issue, Kept>();

export class Issue<At extends string = string> {
  readonly code: string;
  /** Absent, not undefined, on an issue at no field, so the answer has no path. */
  declare readonly path?: Path<At>;

  constructor(code = 'INTERNAL_ERROR', path?: Path<At>, parts = UNRAISED_PARTS) {
    this.code = code;
    if (path !== undefined) this.path = path;
    partsByIssue.set(this, parts);
  }

  /** One step, behind those the issue already names. */
  next(step: Step): Issue<At> {
    return new Issue(this.code, this.path, { ...partsOf(this), steps: [...stepsOf(this), step] });
  }

  /**
   * The same issue at another place: a field, a path below a field, or a root.
   *
   * At a field or a path the issue leaves its root behind, so its message does not end with the
   * directory of a root it no longer stands at. At a root it holds the root, since a handler gets
   * no path of one: the call ends its message with the directory of the root where the answer is
   * written.
   */
  at<At extends string>(path: At): Issue<At>;
  at<const At extends string>(path: readonly [At, ...(string | number)[]]): Issue<At>;
  at(root: Root): Issue<never>;
  at(place: unknown): Issue {
    if (isPlace(place) === false) return unplaced(this.code);
    const { root, ...parts } = partsOf(this);
    if (isPath(place)) return new Issue(this.code, place, parts);
    if (typeof place === 'string') return new Issue(this.code, [place], parts);
    return new Issue(this.code, [place.name], { ...parts, root: place });
  }
}

/**
 * A step the issue already names, such as the list call of its field, says more than one
 * adx names for every issue, so it stays.
 *
 * @param issue - an issue of a refusal
 * @param step - the step it gets when it names none
 * @returns the issue with a step
 */
export const withNext = (issue: Issue, step: Step) =>
  stepsOf(issue).length === 0 ? issue.next(step) : issue;

/**
 * For an issue whose steps depend on the call, such as one to the tool alone, which carries the
 * directories the call moved.
 *
 * @param issue - an issue of a refusal
 * @param steps - the steps it names in place of its own
 * @returns the issue with those steps
 */
export const withSteps = <At extends string>(issue: Issue<At>, steps: readonly Step[]) =>
  new Issue<At>(issue.code, issue.path, { ...partsOf(issue), steps });

/**
 * The one entry of an issue's values.
 *
 * @param issue - an issue at a field with a list
 * @param values - the whole list adx holds for that field
 * @returns the issue with those values, or as it was for a list longer than VALUES_LIMIT
 */
export function withValues<At extends string>(
  issue: Issue<At>,
  values: readonly PossibleValue[],
): Issue<At> {
  if (values.length > VALUES_LIMIT) return issue;
  const kept: Kept = { ...partsOf(issue), [namedValues]: values };
  return new Issue<At>(issue.code, issue.path, kept);
}

/** @returns the values the issue names for its field, or undefined for one that names none */
export function valuesOf(issue: Issue): readonly PossibleValue[] | undefined {
  return partsByIssue.get(issue)?.[namedValues];
}

/**
 * For an issue whose next move depends on the call, such as a field to give first.
 *
 * @param issue - an issue of a refusal
 * @param hint - what the agent does next
 * @returns the issue with that hint
 */
export const withHint = (issue: Issue, hint: string) =>
  new Issue(issue.code, issue.path, { ...partsOf(issue), hint });

/**
 * For an issue no call can fix, such as one of a file the tool ships.
 *
 * @param issue - an issue of a refusal
 * @param hint - what the agent does next
 * @returns the issue with action bug, with that hint
 */
export const asBug = (issue: Issue, hint: string) =>
  new Issue(issue.code, issue.path, { ...partsOf(issue), action: 'bug', hint });

/** @returns the root the issue stands at, or undefined for one at a field or at none */
export const rootOf = (issue: Issue) => partsOf(issue).root;

/**
 * @param issue - an issue at a root
 * @param directory - the directory of the root in the call, as the message shows it
 * @returns the issue with the directory at the end of its message
 */
export const inDirectory = (issue: Issue, directory: string) =>
  new Issue(issue.code, issue.path, {
    ...partsOf(issue),
    message: `${partsOf(issue).message}, in ${directory}`,
  });

/**
 * The tool names the command of such an issue, since only it knows its schemas.
 *
 * @param issue - an INVALID_INPUT issue
 * @param schemaPlace - where it stands in the schema that failed
 * @returns the issue with its schema place
 */
export const withSchemaPlace = <At extends string>(issue: Issue<At>, schemaPlace: SchemaPlace) =>
  new Issue<At>(issue.code, issue.path, { ...partsOf(issue), schemaPlace });

/**
 * The mark stands on a copy made for the one refusal of the source, never on the issue the author
 * made: the same object raised by a handler, or in another call, keeps the list of its field.
 *
 * @param issue - an issue the source of a field refused with
 * @param field - the field whose source it is
 * @returns a copy of the issue with the same code, path and parts, marked with the field
 */
export const raisedFrom = <At extends string>(issue: Issue<At>, field: string) =>
  new Issue<At>(issue.code, issue.path, { ...partsOf(issue), raisedBy: field });

/** @returns the field whose source raised the issue, or undefined for one no source raised */
export const raisedBy = (issue: Issue) => partsOf(issue).raisedBy;

/** @returns where an INVALID_INPUT issue stands in the schema that failed, else undefined */
export const schemaPlaceOf = (issue: Issue) => partsOf(issue).schemaPlace;

/** @returns the steps the issue names, in the order they were given, as the answer resolves them */
export const stepsOf = (issue: Issue): readonly Step[] => partsOf(issue).steps ?? [];

/** The action of the code that raised the issue. */
export const actionOfIssue = (issue: Issue) => partsOf(issue).action;

/**
 * @returns the parts of the issue, for the answer that writes it; an object of the shape of an
 * Issue that no constructor made has none
 */
export const partsOf = (issue: Issue): Parts => partsByIssue.get(issue) ?? UNRAISED_PARTS;

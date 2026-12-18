/**
 * One issue of a refusal: a code at a field, at a place below it, or at no field.
 *
 * Path: the place of an issue, a field first.
 * Issue, Parts: what a code raises, and what it holds beside its code and path.
 * issueAnswer: the issue as the answer writes it.
 * withNext, stepOf: the issue with a step, unless it names one of its own, and its step.
 * withHint, asBug: the issue with a hint of its own in place of its code's, and as a bug.
 * atField: the issue at a place of the input, once the field that named it is known.
 * atRoot, rootOf, inDirectory: the issue at a root, the root it stands at, and its message ended
 * with the directory of that root.
 * raisedFrom, raisedBy: a copy of an issue a source refused with, marked with its field.
 * SchemaPlace, placed, placeOf: where an INVALID_INPUT issue stands in the schema that failed.
 *
 * The parts stay in a table beside the issue, not in private fields: an Issue then has only the
 * members an author reads, and no part shows in its type.
 *
 * @example const issue = new Issue('INVALID_INPUT', ['name'], { action: 'fix', message, hint });
 */
import type { Answer } from './answer.ts';
import type { Root } from './files.ts';
import type { Action } from './answer.action.ts';
import type { Step } from './step.ts';
import { UNRAISED_PARTS } from './limits.ts';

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
  step?: Step;
  place?: SchemaPlace;
  /** The field whose source refused with the issue, set only on a copy made for that refusal. */
  raisedBy?: string;
  /** The root the issue stands at; its path is the name of the root. */
  root?: Root;
};

const partsByIssue = new WeakMap<Issue, Parts>();

export class Issue<P extends string = string> {
  readonly code: string;
  /** Absent, not undefined, on an issue at no field, so the answer has no path. */
  declare readonly path?: Path<P>;

  constructor(code = 'INTERNAL_ERROR', path?: Path<P>, parts = UNRAISED_PARTS) {
    this.code = code;
    if (path !== undefined) this.path = path;
    partsByIssue.set(this, parts);
  }

  /** One step; the last one given wins. */
  next(step: Step): Issue<P> {
    return new Issue(this.code, this.path, { ...partsOf(this), step });
  }
}

/**
 * Without the steps, the step the issue holds stands as it is: its description, and its command
 * when it has a line.
 *
 * @param issue - an issue of a refusal
 * @param next - its steps as the answer writes them, written out for the call
 * @returns its code, its path with dots, its message and hint, and its steps
 */
export function issueAnswer(
  issue: Issue,
  next?: Answer<unknown>['issues'][number]['next'],
): Answer<unknown>['issues'][number] {
  const { message, hint, step } = partsOf(issue);
  return {
    code: issue.code,
    ...(issue.path === undefined ? {} : { path: issue.path.join('.') }),
    message,
    hint,
    next: next ?? (step === undefined ? [] : [stepAnswerOf(step)]),
  };
}

const stepAnswerOf = ({ description, command }: Step) =>
  command === undefined ? { description } : { description, command };

/**
 * A step the issue already names, such as the list call of its field, says more than one
 * adx names for every issue, so it stays.
 *
 * @param issue - an issue of a refusal
 * @param step - the step it gets when it names none
 * @returns the issue with a step
 */
export const withNext = (issue: Issue, step: Step) =>
  partsOf(issue).step === undefined ? issue.next(step) : issue;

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
export function atField<const P extends string>(issue: Issue, path: Path<P>): Issue<P> {
  const { root, ...parts } = partsOf(issue);
  return new Issue(issue.code, path, parts);
}

/**
 * A handler gets no path of a root, so the issue holds the root, and the call ends its message
 * with the directory of the root where the answer is written.
 *
 * @param issue - an issue, such as the one of a directory no field names
 * @param root - the root it concerns
 * @returns the issue at the name of the root
 */
export const atRoot = (issue: Issue, root: Root): Issue =>
  new Issue(issue.code, [root.name], { ...partsOf(issue), root });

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
 * @param place - where it stands in the schema that failed
 * @returns the issue with its place
 */
export const placed = <P extends string>(issue: Issue<P>, place: SchemaPlace) =>
  new Issue<P>(issue.code, issue.path, { ...partsOf(issue), place });

/**
 * The mark stands on a copy made for the one refusal of the source, never on the issue the author
 * made: the same object raised by a handler, or in another call, keeps the list of its field.
 *
 * @param issue - an issue the source of a field refused with
 * @param field - the field whose source it is
 * @returns a copy of the issue with the same code, path and parts, marked with the field
 */
export const raisedFrom = <P extends string>(issue: Issue<P>, field: string) =>
  new Issue<P>(issue.code, issue.path, { ...partsOf(issue), raisedBy: field });

/** @returns the field whose source raised the issue, or undefined for one no source raised */
export const raisedBy = (issue: Issue) => partsOf(issue).raisedBy;

/** @returns where an INVALID_INPUT issue stands in the schema that failed, else undefined */
export const placeOf = (issue: Issue) => partsOf(issue).place;

/** @returns the step the issue names, which the answer writes out, or undefined */
export const stepOf = (issue: Issue) => partsOf(issue).step;

/** The action of the code that raised the issue. */
export const actionOfIssue = (issue: Issue) => partsOf(issue).action;

// An object of the shape of an Issue that no constructor made has no parts.
const partsOf = (issue: Issue) => partsByIssue.get(issue) ?? UNRAISED_PARTS;

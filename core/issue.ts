import type { Root } from './files.ts';
import type { Action } from './answer.action.ts';
import type { PossibleValue } from './answer.schema.ts';
import type { Step } from './step.ts';
import { isArray } from './types.ts';
import { DECLARATION_FACTS, UNRAISED_PARTS, VALUES_LIMIT } from './limits.ts';

export type Path<At extends string> = readonly [At, ...(string | number)[]];

export const isPath = (place: string | Path<string> | Root): place is Path<string> =>
  Array.isArray(place);

export function isPlace(value: unknown): value is string | Path<string> | Root {
  if (typeof value === 'string') return true;
  if (isArray(value)) {
    const [field, ...below] = value;
    return (
      typeof field === 'string' && below.every(part => ['string', 'number'].includes(typeof part))
    );
  }
  return (
    typeof value === 'object' && value !== null && 'name' in value && typeof value.name === 'string'
  );
}

export function unplaced(code: string) {
  const { action, hint } = DECLARATION_FACTS;
  const message = `an issue of the code ${code} was placed at no field, path or root`;
  return new Issue<never>(DECLARATION_FACTS.code, undefined, { action, message, hint });
}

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
  steps?: readonly Step[];
  schemaPlace?: SchemaPlace;
  raisedBy?: string;
  root?: Root;
};

const namedValues = Symbol('values');
type Kept = Parts & { readonly [namedValues]?: readonly PossibleValue[] };
// A table, not private fields: an Issue has only the members an author reads, and its type shows
// no part.
const partsByIssue = new WeakMap<Issue, Kept>();

export class Issue<At extends string = string> {
  readonly code: string;
  declare readonly path?: Path<At>;

  constructor(code = 'INTERNAL_ERROR', path?: Path<At>, parts = UNRAISED_PARTS) {
    this.code = code;
    if (path !== undefined) this.path = path;
    partsByIssue.set(this, parts);
  }

  next(step: Step): Issue<At> {
    return new Issue(this.code, this.path, { ...partsOf(this), steps: [...stepsOf(this), step] });
  }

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

export const withNext = (issue: Issue, step: Step) =>
  stepsOf(issue).length === 0 ? issue.next(step) : issue;

export const withSteps = <At extends string>(issue: Issue<At>, steps: readonly Step[]) =>
  new Issue<At>(issue.code, issue.path, { ...partsOf(issue), steps });

export function withValues<At extends string>(
  issue: Issue<At>,
  values: readonly PossibleValue[],
): Issue<At> {
  if (values.length > VALUES_LIMIT) return issue;
  const kept: Kept = { ...partsOf(issue), [namedValues]: values };
  return new Issue<At>(issue.code, issue.path, kept);
}

export function valuesOf(issue: Issue): readonly PossibleValue[] | undefined {
  return partsByIssue.get(issue)?.[namedValues];
}

export const withHint = (issue: Issue, hint: string) =>
  new Issue(issue.code, issue.path, { ...partsOf(issue), hint });

export const asBug = (issue: Issue, hint: string) =>
  new Issue(issue.code, issue.path, { ...partsOf(issue), action: 'bug', hint });

export const rootOf = (issue: Issue) => partsOf(issue).root;

export const inDirectory = (issue: Issue, directory: string) =>
  new Issue(issue.code, issue.path, {
    ...partsOf(issue),
    message: `${partsOf(issue).message}, in ${directory}`,
  });

export const withSchemaPlace = <At extends string>(issue: Issue<At>, schemaPlace: SchemaPlace) =>
  new Issue<At>(issue.code, issue.path, { ...partsOf(issue), schemaPlace });

export const raisedFrom = <At extends string>(issue: Issue<At>, field: string) =>
  new Issue<At>(issue.code, issue.path, { ...partsOf(issue), raisedBy: field });

export const raisedBy = (issue: Issue) => partsOf(issue).raisedBy;

export const schemaPlaceOf = (issue: Issue) => partsOf(issue).schemaPlace;

export const stepsOf = (issue: Issue): readonly Step[] => partsOf(issue).steps ?? [];

export const actionOfIssue = (issue: Issue) => partsOf(issue).action;

export const partsOf = (issue: Issue): Parts => partsByIssue.get(issue) ?? UNRAISED_PARTS;

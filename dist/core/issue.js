import { isArray } from "./types.js";
import { DECLARATION_FACTS, UNRAISED_PARTS, VALUES_LIMIT } from "./limits.js";
export const isPath = (place) => Array.isArray(place);
export function isPlace(value) {
    if (typeof value === 'string')
        return true;
    if (isArray(value)) {
        const [field, ...below] = value;
        return (typeof field === 'string' && below.every(part => ['string', 'number'].includes(typeof part)));
    }
    return (typeof value === 'object' && value !== null && 'name' in value && typeof value.name === 'string');
}
export function unplaced(code) {
    const { action, hint } = DECLARATION_FACTS;
    const message = `an issue of the code ${code} was placed at no field, path or root`;
    return new Issue(DECLARATION_FACTS.code, undefined, { action, message, hint });
}
const namedValues = Symbol('values');
// A table, not private fields: an Issue has only the members an author reads, and its type shows
// no part.
const partsByIssue = new WeakMap();
export class Issue {
    code;
    constructor(code = 'INTERNAL_ERROR', path, parts = UNRAISED_PARTS) {
        this.code = code;
        if (path !== undefined)
            this.path = path;
        partsByIssue.set(this, parts);
    }
    next(step) {
        return new Issue(this.code, this.path, { ...partsOf(this), steps: [...stepsOf(this), step] });
    }
    at(place) {
        if (isPlace(place) === false)
            return unplaced(this.code);
        const { root, ...parts } = partsOf(this);
        if (isPath(place))
            return new Issue(this.code, place, parts);
        if (typeof place === 'string')
            return new Issue(this.code, [place], parts);
        return new Issue(this.code, [place.name], { ...parts, root: place });
    }
}
export const withNext = (issue, step) => stepsOf(issue).length === 0 ? issue.next(step) : issue;
export const withSteps = (issue, steps) => new Issue(issue.code, issue.path, { ...partsOf(issue), steps });
export function withValues(issue, values) {
    if (values.length > VALUES_LIMIT)
        return issue;
    const kept = { ...partsOf(issue), [namedValues]: values };
    return new Issue(issue.code, issue.path, kept);
}
export function valuesOf(issue) {
    return partsByIssue.get(issue)?.[namedValues];
}
export const withHint = (issue, hint) => new Issue(issue.code, issue.path, { ...partsOf(issue), hint });
export const asBug = (issue, hint) => new Issue(issue.code, issue.path, { ...partsOf(issue), action: 'bug', hint });
export const rootOf = (issue) => partsOf(issue).root;
export const inDirectory = (issue, directory) => new Issue(issue.code, issue.path, {
    ...partsOf(issue),
    message: `${partsOf(issue).message}, in ${directory}`,
});
export const withSchemaPlace = (issue, schemaPlace) => new Issue(issue.code, issue.path, { ...partsOf(issue), schemaPlace });
export const raisedFrom = (issue, field) => new Issue(issue.code, issue.path, { ...partsOf(issue), raisedBy: field });
export const raisedBy = (issue) => partsOf(issue).raisedBy;
export const schemaPlaceOf = (issue) => partsOf(issue).schemaPlace;
export const stepsOf = (issue) => partsOf(issue).steps ?? [];
export const actionOfIssue = (issue) => partsOf(issue).action;
export const partsOf = (issue) => partsByIssue.get(issue) ?? UNRAISED_PARTS;

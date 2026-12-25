import type { Root } from './files.ts';
import type { Action } from './answer.action.ts';
import type { PossibleValue } from './answer.schema.ts';
import type { Step } from './step.ts';
export type Path<At extends string> = readonly [At, ...(string | number)[]];
export declare const isPath: (place: string | Path<string> | Root) => place is Path<string>;
export declare function isPlace(value: unknown): value is string | Path<string> | Root;
export declare function unplaced(code: string): Issue<never>;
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
export declare class Issue<At extends string = string> {
    readonly code: string;
    readonly path?: Path<At>;
    constructor(code?: string, path?: Path<At>, parts?: Parts);
    next(step: Step): Issue<At>;
    at<At extends string>(path: At): Issue<At>;
    at<const At extends string>(path: readonly [At, ...(string | number)[]]): Issue<At>;
    at(root: Root): Issue<never>;
}
export declare const withNext: (issue: Issue, step: Step) => Issue<string>;
export declare const withSteps: <At extends string>(issue: Issue<At>, steps: readonly Step[]) => Issue<At>;
export declare function withValues<At extends string>(issue: Issue<At>, values: readonly PossibleValue[]): Issue<At>;
export declare function valuesOf(issue: Issue): readonly PossibleValue[] | undefined;
export declare const withHint: (issue: Issue, hint: string) => Issue<string>;
export declare const asBug: (issue: Issue, hint: string) => Issue<string>;
export declare const rootOf: (issue: Issue) => Root<boolean> | undefined;
export declare const inDirectory: (issue: Issue, directory: string) => Issue<string>;
export declare const withSchemaPlace: <At extends string>(issue: Issue<At>, schemaPlace: SchemaPlace) => Issue<At>;
export declare const raisedFrom: <At extends string>(issue: Issue<At>, field: string) => Issue<At>;
export declare const raisedBy: (issue: Issue) => string | undefined;
export declare const schemaPlaceOf: (issue: Issue) => SchemaPlace | undefined;
export declare const stepsOf: (issue: Issue) => readonly Step[];
export declare const actionOfIssue: (issue: Issue) => Action;
export declare const partsOf: (issue: Issue) => Parts;

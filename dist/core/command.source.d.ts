import type { PossibleValue } from './answer.schema.ts';
import type { Issue } from './issue.ts';
import type { Refused } from './refused.ts';
import type { Step, Target } from './step.ts';
import type { Maybe } from './types.ts';
export declare const requirementBrand: unique symbol;
export declare const existingBrand: unique symbol;
export declare const refBrand: unique symbol;
export interface Requirement<Field extends string> {
    readonly [requirementBrand]: Field;
}
export type Source<Fields> = (input: Partial<Fields>, ctx: {
    refuse: <At extends keyof Fields & string>(...issues: [Issue<At>, ...Issue<At>[]]) => Refused<At>;
}) => Maybe<PossibleValue[] | Requirement<keyof Fields & string> | Refused<keyof Fields & string>>;
export interface Existing<Fields> {
    readonly [existingBrand]: (input: Partial<Fields>) => Maybe<string[]>;
}
export interface ListRef {
    readonly [refBrand]: 'key' | 'detail';
}
type Asking = {
    ask(input: Readonly<Record<string, unknown>>, ctx: {
        refuse: <At extends string>(...issues: [Issue<At>, ...Issue<At>[]]) => Refused<At>;
    }): Maybe<PossibleValue[] | Requirement<string> | Refused>;
}['ask'];
export type Declared = Asking | Existing<never> | ListRef;
export interface Sourced extends Target {
    sourceOf(field: string): Declared | undefined;
    enumValuesOf(field: string): readonly PossibleValue[] | undefined;
}
export type Known = {
    given: Readonly<Record<string, unknown>>;
    checked: Readonly<Record<string, unknown>>;
};
export type Listed = {
    values: readonly PossibleValue[];
} | {
    existing: readonly string[];
} | {
    issues: readonly [Issue, ...Issue[]];
};
export interface Sources {
    listed(command: Sourced, field: string, known: Known): Promise<Listed>;
    outside(command: Sourced, known: Known): Promise<Issue[]>;
    accepts(command: Sourced, carried: Known, beside: Known, listed: string | undefined): Promise<Record<string, unknown>>;
    listStep(command: Sourced, issue: Issue, given: Known['given']): Step | undefined;
}
export {};

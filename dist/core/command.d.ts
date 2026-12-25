import type { Obj } from './command.schema.ts';
import type { Mock } from './remote.ts';
import type { Step } from './step.ts';
export declare const builtFor: unique symbol;
export declare const realRun: unique symbol;
export type Used<GlobalFields, Use> = [Use] extends [false] ? {} : Omit<GlobalFields, keyof Use> & Partial<Pick<GlobalFields, keyof Use & keyof GlobalFields>>;
export type UseGiven<GlobalFields, Use, OwnFields> = [Use] extends [false] ? {
    [Key in Exclude<keyof GlobalFields, keyof OwnFields>]?: never;
} : Used<GlobalFields, Use>;
export interface Samples<RootName extends string = string> {
    mocks?: Mock[];
    env?: Record<string, string>;
    seed?: {
        readonly [Key in RootName]?: string;
    };
    skillFile?: string;
}
export interface AdxFields {
    dryRun: boolean;
    replace: boolean;
    fields: readonly string[];
    cursor: string;
}
export interface TakenBy {
    read: 'fields';
    list: 'cursor' | 'fields';
    effect: 'dryRun' | 'replace';
}
export interface AnyList {
    readonly [builtFor]: (global: never) => unknown;
    readonly item: Obj;
    step(): Step;
}

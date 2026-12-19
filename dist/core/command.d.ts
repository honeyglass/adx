/**
 * What every feature names of a command: how it takes the global fields and the options of adx,
 * what only the test knows, its brands, and any list as keyOf takes it.
 *
 * Used, UseGiven: how one command takes the global fields.
 * Samples: what only the test knows of the surroundings; invoke takes its env, mocks and seed.
 * AdxFields: the options of adx an input may hold as fields, which invoke takes.
 * TakenBy: the options of adx each kind takes beside those every command takes.
 * AnyList: any list, whatever it takes and lists, as keyOf takes it.
 * builtFor, realRun: the brands of a command, real symbols, so command/ keys its class with them.
 *
 * @example export const keyOf = (list: AnyList) => made(list, 'key');
 */
import type { Obj } from './command.schema.ts';
import type { Mock } from './remote.ts';
import type { Step } from './step.ts';
export declare const builtFor: unique symbol;
export declare const realRun: unique symbol;
export type Used<GlobalFields, Use> = [Use] extends [false] ? {} : Omit<GlobalFields, keyof Use> & Partial<Pick<GlobalFields, keyof Use & keyof GlobalFields>>;
/**
 * What a caller passes of `GlobalFields` beside the command's `OwnFields`: a command with
 * `global: false` refuses each global field it has no own field of that name for, so passing one
 * does not compile.
 */
export type UseGiven<GlobalFields, Use, OwnFields> = [Use] extends [false] ? {
    [Key in Exclude<keyof GlobalFields, keyof OwnFields>]?: never;
} : Used<GlobalFields, Use>;
/** What only the test knows of a tool's surroundings, for invoke, run() and conformance. */
export interface Samples<RootName extends string = string> {
    /** The mocks that answer in place of the servers of their remotes, and of the programs. */
    mocks?: Mock[];
    /** The variables of the call; none of the process reaches it. */
    env?: Record<string, string>;
    /**
     * One directory of files per root, by the root's name, copied into the directory of that root. A
     * root without one starts empty; a name that is no root of the tool is refused.
     */
    seed?: {
        readonly [Key in RootName]?: string;
    };
    /**
     * The repository's SKILL.md, relative to the test's working directory. Only the check "agent
     * skill" reads it, for a tool that names a `skill`.
     */
    skillFile?: string;
}
/** The options of adx a call may hold as fields of its input, each with the type of its value. */
export interface AdxFields {
    dryRun: boolean;
    replace: boolean;
    fields: readonly string[];
    cursor: string;
}
/** The options of adx each kind takes beside those every command takes, by the kind. */
export interface TakenBy {
    read: 'fields';
    list: 'cursor' | 'fields';
    effect: 'dryRun' | 'replace';
}
/** Any list, whatever it takes and lists, as keyOf takes it: its brand, its item and its step. */
export interface AnyList {
    readonly [builtFor]: (global: never) => unknown;
    readonly item: Obj;
    step(): Step;
}

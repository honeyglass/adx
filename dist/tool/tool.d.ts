import type { After, Commands, Empty, Global, Obj, Table } from '../command/index.ts';
import type { Program, Remote, Root, Step, Stored } from '../core/index.ts';
import type { Schemas } from '../shapes/index.ts';
import type { Hint } from '../steps/index.ts';
/** A brand on the type level only, which no value has. */
declare const rootsOf: unique symbol;
/** `N` names the tool's roots, so the seed of the test kit takes only those. */
export interface Tool<N extends string = string> {
    /**
     * Runs one call. It is the outermost function: a refusal that reaches it is answered by its
     * action, and any other error once, here, as a bug with exit code 2. It never rejects.
     */
    main(): Promise<void>;
    readonly [rootsOf]?: N;
}
type Maybe<T> = T | Promise<T>;
export interface ToolSpec<G extends Obj, N extends string = string> {
    name: string;
    version: string;
    description: string;
    /**
     * The name of the agent skill, which lies where Claude Code looks for it:
     * `~/.claude/skills/<name>/SKILL.md`, put there by the tool's own install. The tool never opens
     * the file; the start answer shows the name, and the test kit checks that it is a skill.
     */
    skill?: string;
    roots?: (Root & {
        readonly name: N;
    })[];
    remotes?: Remote[];
    /** Every program the tool runs; adx runs no other, and `schema` lists them. */
    programs?: Program[];
    /** Every kind of data the tool keeps, so `schema` shows its format number and the test kit checks it. */
    stored?: Stored<any, any>[];
    /** Leave out for a tool whose commands share no input. */
    global?: Global<G>;
    /** Every command of the tool. A command built for another global input does not compile here. */
    commands: Commands<NoInfer<G>>;
    /**
     * Schemas a caller writes and no command takes whole, each under the word that names it.
     * `schema` lists the names, `schema <name>` prints one, and an `INVALID_INPUT` issue inside one
     * names that call.
     */
    schemas?: Schemas;
    /** Steps `after` a command, for the steps that cross directories. */
    next?: After<NoInfer<G>>[];
    /** The command of a `hint` for a code, for the hints that cross directories. */
    hints?: Hint[];
    /** The first steps of the start answer (the tool called alone). */
    start?: () => Maybe<Step[]>;
}
/** What one call reads of a tool. */
export type Shell = {
    readonly name: string;
    readonly version: string;
    readonly description: string;
    readonly skill: string | undefined;
    readonly commands: Table;
    readonly roots: readonly Root[];
    readonly remotes: readonly Remote[];
    readonly programs: readonly Program[];
    readonly stored: readonly Stored<unknown, never>[];
    readonly schemas: Schemas;
    readonly next: readonly object[];
    readonly hints: readonly Hint[];
    readonly start: (() => Maybe<readonly Step[]>) | undefined;
};
export declare function tool<G extends Obj = Empty, N extends string = never>(spec: ToolSpec<G, N>): Tool<N>;
export declare const specOf: (made: object) => Shell | undefined;
export {};

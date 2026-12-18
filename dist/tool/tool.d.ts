import type { After, Commands, Empty, Obj, Table } from '#command';
import type { Program, Remote, Root, Step, Stored } from '#core';
import type { Schemas } from '#schemas';
/** A brand on the type level only, which no value has. */
declare const rootsOf: unique symbol;
/** `RootName` names the tool's roots, so the seed of the test kit takes only those. */
export interface Tool<RootName extends string = string> {
    /**
     * Runs one call. It is the outermost function: a refusal that reaches it is answered by its
     * action, and any other error once, here, as a bug with exit code 2. It never rejects.
     */
    main(): Promise<void>;
    readonly [rootsOf]?: RootName;
}
type Maybe<Value> = Value | Promise<Value>;
export interface ToolSpec<GlobalInput extends Obj, RootName extends string = string> {
    name: string;
    version: string;
    description: string;
    /**
     * The name of the agent skill, which lies where Claude Code looks for it:
     * `~/.claude/skills/<name>/SKILL.md`, put there by the tool's own install. The tool never opens
     * the file; the start answer and `schema` show the name, and the test kit checks that it is a
     * skill.
     */
    skill?: string;
    roots?: (Root & {
        readonly name: RootName;
    })[];
    remotes?: Remote[];
    /** Every program the tool runs; adx runs no other, and `schema` lists them. */
    programs?: Program[];
    /** Every kind of data the tool keeps, so `schema` shows its version and the test kit checks it. */
    stored?: Stored<any, any>[];
    /** Every command of the tool; the global input they were made for is the tool's. */
    commands: Commands<GlobalInput>;
    /**
     * Schemas a caller writes and no command takes whole, each under the word that names it.
     * `schema` lists the names, `schema <name>` prints one, and an `INVALID_INPUT` issue inside one
     * names that call.
     */
    schemas?: Schemas;
    /** Steps `after` a command or a code, for the steps that cross directories. */
    next?: After<NoInfer<GlobalInput>>[];
    /** The first steps of the start answer (the tool called alone). */
    start?: () => Maybe<Step[]>;
}
/** What one call reads of a tool. */
export type ResolvedSpec = {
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
    readonly start: (() => Maybe<readonly Step[]>) | undefined;
};
export declare function tool<GlobalInput extends Obj = Empty, RootName extends string = never>(spec: ToolSpec<GlobalInput, RootName>): Tool<RootName>;
export declare const specOf: (made: object) => ResolvedSpec | undefined;
export {};

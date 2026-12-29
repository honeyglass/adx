import type { After, Commands, Empty, Table } from '#command';
import type { AnyGlobal, Maybe, Program, Remote, Root, Step, Stored } from '#core';
import type { Schemas } from '#schemas';
declare const rootsOf: unique symbol;
export interface Tool<RootName extends string = string> {
    main(): Promise<void>;
    readonly [rootsOf]?: RootName;
}
export interface ToolSpec<GlobalInput extends AnyGlobal, RootName extends string = string> {
    name: string;
    version: string;
    description: string;
    skill?: string;
    roots?: (Root & {
        readonly name: RootName;
    })[];
    remotes?: Remote[];
    programs?: Program[];
    stored?: Stored<unknown, unknown>[];
    commands: Commands<GlobalInput>;
    schemas?: Schemas;
    next?: After<NoInfer<GlobalInput>>[];
    start?: () => Maybe<Step[]>;
}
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
export declare function tool<GlobalInput extends AnyGlobal = Empty, RootName extends string = never>(spec: ToolSpec<GlobalInput, RootName>): Tool<RootName>;
export declare const specOf: (made: object) => ResolvedSpec | undefined;
export {};

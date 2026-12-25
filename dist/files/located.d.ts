import type { Disk, Issue, Network, Root, Scope, Surroundings } from '#core';
export type Moved = {
    option: string;
    directory: string;
};
type Tool = {
    name: string;
    roots: readonly Root[];
};
type Where = {
    directory: string;
    moved: boolean;
};
export declare function within<Returned>(call: Located, work: () => Promise<Returned>): Promise<Returned>;
export declare function running(): Located | undefined;
export declare function located(): Located;
export declare class Located {
    #private;
    readonly disk: Disk;
    readonly network: Network;
    readonly scope: Scope;
    readonly fields: readonly string[];
    constructor(tool: Tool, around: Surroundings, given: Readonly<Record<string, string>>, fields: readonly string[]);
    directoryOf(root: Root): Where;
    issues(): Issue[];
    placed(issues: readonly Issue[]): Issue[];
    moved(): Moved[];
}
export declare function seedDirectories(tool: Tool, around: Surroundings, seeded: readonly string[]): {
    root: Root<boolean>;
    directory: string | undefined;
}[];
export {};

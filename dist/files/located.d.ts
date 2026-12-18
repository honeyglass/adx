import type { Disk, Issue, Network, Root, Scope, Surroundings } from '#core';
export type Moved = {
    option: string;
    directory: string;
};
/** The tool's name, for the default directory `~/.<name>`, and the roots it lists. */
type Tool = {
    name: string;
    roots: readonly Root[];
};
/** `moved` is set for a root whose variable or option named its directory. */
type Where = {
    directory: string;
    moved: boolean;
};
/**
 * @param call - the roots of the call
 * @param work - the call, which reads and writes files through its roots
 * @returns what the work answers; its error is thrown as it came
 */
export declare function within<Returned>(call: Located, work: () => Promise<Returned>): Promise<Returned>;
/** @returns the call of a tool that runs, or undefined while none runs */
export declare function running(): Located | undefined;
/** @throws a bug refusal, DECLARATION, for a file used while no call of its tool runs */
export declare function located(): Located;
export declare class Located {
    #private;
    readonly disk: Disk;
    /** The parser of the call, which checks an address a field names as its requests would. */
    readonly network: Network;
    readonly scope: Scope;
    /** The top fields of the command that runs, where a file may stand beside its own root. */
    readonly fields: readonly string[];
    constructor(tool: Tool, around: Surroundings, given: Readonly<Record<string, string>>, fields: readonly string[]);
    /**
     * @param root - a root of the tool
     * @returns its directory, which a default envDir directory need not have yet
     * @throws a refusal ROOT_NOT_FOUND at the root for a directory that is not there, whatever used
     * the root, DECLARATION for a root the tool does not list
     */
    directoryOf(root: Root): Where;
    /**
     * A moved directory is checked before the call runs, so a wrong one never stands in a step; a
     * marker is looked for only when its root is used, since a command may not need it. A refusal
     * of a root itself stands at the root, here as at its use.
     *
     * @returns one issue at the root per root the call moved to a directory that is not there,
     * ROOT_NOT_FOUND, or whose directory the system refuses, SYSTEM_REFUSED; and INVALID_INPUT at the
     * seed of a root a test seeded and the call moved, whatever moved it, since the kit filled the
     * directory the root has unmoved
     */
    issues(): Issue[];
    /**
     * A handler gets no path of a root, so adx writes the directory where the issue is shown. A root
     * whose directory the call cannot find keeps the message as it came.
     *
     * @param issues - the issues of a refusal of the call
     * @returns each issue at a root with the directory of the root at the end of its message
     * @throws a bug refusal, DECLARATION, for an issue at a root the tool does not list
     */
    placed(issues: readonly Issue[]): Issue[];
    /**
     * Only a root from envDir moves, so no marker is looked for here.
     *
     * @returns each root the call moved, with its directory, for the commands adx names
     */
    moved(): Moved[];
}
/**
 * A marker and cwd follow the working directory, so their seed lies there; a root from envDir
 * lies in the scratch directory of the call, and one at a fixed path where it is.
 *
 * @param tool - the name of the tool and its roots
 * @param around - the home directory and the working directory of the call
 * @param seeded - the names of the roots a test seeds
 * @returns each of those roots with the directory of it that nobody moved, undefined for one that
 * is not there
 * @throws any other refusal of a directory, such as DECLARATION for a location with no place
 */
export declare function seedDirectories(tool: Tool, around: Surroundings, seeded: readonly string[]): {
    root: Root<boolean>;
    directory: string | undefined;
}[];
export {};

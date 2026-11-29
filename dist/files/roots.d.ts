import type { Issue } from '../core/index.ts';
import type { Root, RootOption, RootSource } from '../core/index.ts';
/** `location` is the folder as the author writes it, absolute or with `~`. */
export type Place = {
    kind: 'env';
    variable: string;
    location: string | undefined;
} | {
    kind: 'marker';
    file: string;
} | {
    kind: 'cwd';
};
/**
 * A folder the person can move with a variable. Without a location, the folder is `~/.<tool name>`,
 * such as `~/.hello`; a second argument sets a location of its own.
 */
export declare function envDir(variable: string, location?: string): RootSource;
export declare function marker(file: string): RootSource;
export declare const cwd: RootSource;
/**
 * A root from `envDir` also takes an option named after the root, such as `--home`, which wins
 * over the variable. The option cannot be switched off. `does` and `readOnly` are kept as they
 * came: the start checks refuse a root without `does` (decision 97), and a `readOnly` that is no
 * boolean (decision 96).
 */
export declare function root<N extends string>(name: N, from: RootSource, options: {
    does: string;
    readOnly?: boolean;
}): Root & {
    readonly name: N;
};
/**
 * An allow-list: a root takes a write only when `readOnly` is left out or `false`. Any other
 * value only reads, and the start checks refuse one that is no boolean.
 *
 * @returns whether adx stages no write into the root
 */
export declare const isReadOnly: (root: Root) => boolean;
/** @returns the DECLARATION of a root whose `readOnly` is neither absent nor a boolean */
export declare function readOnlyIssue(root: Root): Issue | undefined;
/** @returns what the root holds, or undefined for a root made without it or not by adx */
export declare const doesOf: (root: Root) => string | undefined;
/**
 * `schema` answers the same in every folder, so it shows the place no variable or option moved
 * (decision 97); a marker and cwd have no fixed folder, so they are said in words.
 *
 * @param root - a root of the tool
 * @param tool - the name of the tool, for the default folder `~/.<tool>`
 * @returns where the root lies by default, or undefined for a root adx did not make
 */
export declare function shownPlace(root: Root, tool: string): string | undefined;
/**
 * A root from envDir takes an option of its name, which wins over its variable.
 *
 * @param roots - the roots of a tool
 * @returns each root by its name, with its variable when it is a root from envDir
 */
export declare const rootOptions: (roots: readonly Root[]) => RootOption[];
/** @returns where the root lies, or undefined for a value adx did not make */
export declare const placeOf: (value: object) => Place | undefined;
/** @returns whether the root lies where the working directory is: a marker and cwd */
export declare const followsCwd: (root: Root) => boolean;

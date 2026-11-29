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
 * over the variable. The option cannot be switched off. `does` is kept as it came: the start
 * checks refuse a root without one (decision 97).
 */
export declare function root<N extends string>(name: N, from: RootSource, options: {
    does: string;
}): Root<N>;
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

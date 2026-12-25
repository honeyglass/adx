import { Issue } from '#core';
import type { Entry, Root } from '#core';
export type Found = {
    rel: string;
    path: string;
    entry: Entry;
} | {
    rel: string;
    path: undefined;
};
export type Target = {
    rel: string;
    path: string;
    entry: 'file' | 'link' | undefined;
    directories: string[];
};
export declare function found(root: Root, rel: string, name: string, chosen: boolean): Found | Issue;
export declare function target(root: Root, rel: string, name: string, chosen: boolean): Target | Issue;
export declare function kindIssue(root: Root, rel: string, kind: 'in' | 'out' | 'dir', name: string): Issue<string> | undefined;
export declare const notFound: (root: Root, name: string) => Issue<never>;
export declare const noFile: (name: string, entry: Entry) => Issue<never>;
export declare const noDirectory: (name: string, entry: Entry) => Issue<never>;
export declare function openedOrThrown<Value>(at: Value | Issue): Value;
export declare function readOrThrown<Returned>(work: () => Returned): Returned;
export declare function chosenRel(root: Root, rel: string, write: boolean): string;
export declare function rootIn(roots: readonly [Root, ...Root[]], rel: string): "unplaced" | {
    root: Root<boolean>;
    path: string;
} | undefined;
export declare function absoluteIn(root: Root, rel: string): string | undefined;
export declare function writeIssue(root: Root, rel: string, name: string): Issue<never> | undefined;
export declare function cleaned(rel: string): string;

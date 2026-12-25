import type { Disk, Issue } from '#core';
import type { Root, RootOption, RootSource } from '#core';
export type Place = {
    kind: 'env';
    variable: string;
    location: string | undefined;
} | {
    kind: 'marker';
    file: string;
} | {
    kind: 'cwd';
} | {
    kind: 'fixed';
    path: string | URL;
};
export declare function envDir(variable: string, location?: string): RootSource;
export declare function marker(file: string): RootSource;
export declare const cwd: RootSource;
export declare function root<RootName extends string, const ReadOnly extends boolean = false>(name: RootName, from: RootSource, options: {
    description: string;
    readOnly?: ReadOnly;
}): Root<ReadOnly> & {
    readonly name: RootName;
};
export declare function root<RootName extends string>(name: RootName, from: string | URL, options: {
    description: string;
    readOnly: true;
}): Root<true> & {
    readonly name: RootName;
};
export declare const isReadOnly: (root: Root) => boolean;
export declare function readOnlyIssue(root: Root): Issue | undefined;
export declare function fixedIssue(root: Root, disk: Disk): Issue | undefined;
export declare function fixedPathOf(root: Root, from: string | URL, disk: Disk): string | Issue;
export declare function markerIssue(root: Root): Issue | undefined;
export declare function locationIssue(root: Root): Issue | undefined;
export declare const descriptionOf: (root: Root) => string | undefined;
export declare function shownLocation(root: Root, tool: string): string | undefined;
export declare const rootOptions: (roots: readonly Root[]) => RootOption[];
export declare const placeOf: (value: object) => Place | undefined;
export declare function shippedIssue(root: Root, issue: Issue): Issue<string>;
export declare const followsCwd: (root: Root) => boolean;

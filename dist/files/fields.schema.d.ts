import { z } from 'zod';
import type { Dir, File, RemoteFile, Remote, Root } from '#core';
export type Roots = Root<boolean> | readonly [Root<boolean>, ...Root<boolean>[]];
export declare function dir(roots: Roots, options: {
    label: string;
}): z.ZodType<Dir, string>;
export declare function inFile(roots: Roots, options: {
    label: string;
    remote?: undefined;
}): z.ZodType<File, string>;
export declare function inFile(roots: Roots, options: {
    label: string;
    remote: Remote<true>;
}): z.ZodType<File | RemoteFile, string>;
export declare function outFile(root: Root, options: {
    label: string;
}): z.ZodType<File, string>;
export declare const isUnnamed: (schema: object) => boolean;
export declare const writtenRoot: (schema: object) => Root<boolean> | undefined;
export declare const rootsOf: (schema: object) => readonly Root<boolean>[];
export declare const remoteOf: (schema: object) => Remote<true> | undefined;
export declare function id(): z.ZodString;
export declare function multiline(): z.ZodString;

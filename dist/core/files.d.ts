import type { Checked, Schema, Unmixed } from './command.schema.ts';
import type { Written } from './files.schema.ts';
import type { Issue } from './issue.ts';
import type { LinkedDir } from './program.ts';
export interface Stored<Current, Oldest = Current> {
    readonly name: string;
    readonly version: number;
    migrate<FormatSchema extends Schema>(version: number, schema: FormatSchema & Unmixed<FormatSchema>, up: (old: Checked<FormatSchema>) => Oldest): Stored<Current, Checked<FormatSchema>>;
    stringify(value: Current): string;
    parse(text: string): Current;
}
export interface File {
    readonly path: string;
    readonly typed: string;
    readonly exists: boolean;
    text(limit: number): Promise<string>;
    bytes(limit: number): Promise<Uint8Array>;
    json<Current>(limit: number, schema: Stored<Current, unknown>): Promise<Current>;
    json<FileSchema extends Schema>(limit: number, schema: FileSchema & Unmixed<FileSchema>): Promise<Checked<FileSchema>>;
}
export interface RemoteFile {
    readonly url: string;
    readonly typed: string;
    text(limit: number): Promise<string>;
    bytes(limit: number): Promise<Uint8Array>;
}
export interface Dir {
    readonly path: string;
    walk(suffix?: string): AsyncIterable<File>;
}
export interface Root<out ReadOnly extends boolean = boolean> {
    readonly name: string;
    file(path: string, options: {
        at?: string | Root;
        label: string;
    }): File;
    list(dir: string, suffix: string, options: {
        at?: string | Root;
        label: string;
    }): Promise<(File & {
        stem: string;
    })[]>;
    dir(path: string): LinkedDir<ReadOnly>;
}
declare const sourceOf: unique symbol;
export interface RootSource {
    readonly [sourceOf]?: never;
}
export type Changes = NonNullable<Written['changes']>;
export interface FileWriter {
    write(file: File, data: string | Uint8Array, options?: {
        mode?: number;
    }): Written;
    update(file: File, limit: number, change: (old: string) => string): Promise<Written>;
}
export declare const shownAs: (handle: File | Dir, path: string) => undefined;
export declare const shownPathOf: (value: unknown) => string | undefined;
export type RootOption = {
    name: string;
    variable?: string;
};
export declare const movable: (roots: readonly RootOption[]) => {
    name: string;
    variable: string;
}[];
export interface Writer {
    paths(input: unknown): Promise<Issue[]>;
    readonly files: FileWriter;
    readonly writes: number;
    readonly staged: number;
    commit(): Promise<void>;
    written(): readonly string[];
}
export {};

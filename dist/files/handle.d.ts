import type { Issue } from '#core';
import type { Checked, Dir, File, Path, Root, Schema, Stored } from '#core';
export type Kind = 'plain' | 'walked' | 'in' | 'out' | 'dir';
export type Named = {
    at?: Place;
    label?: string;
    typed?: string;
};
export type Place = Path<string> | Root;
export declare class Handle implements File {
    #private;
    readonly root: Root;
    readonly path: string;
    readonly kind: Kind;
    constructor(root: Root, path: string, kind: Kind, named: Named);
    get typed(): string;
    get chosen(): boolean;
    writeIssue(): Issue<never> | undefined;
    get name(): string;
    get label(): string | undefined;
    place(at: Path<string>): void;
    within<Returned>(work: () => Returned): Returned;
    placed(error: unknown): unknown;
    get exists(): boolean;
    bytes(limit: number): Promise<Uint8Array<ArrayBufferLike>>;
    text(limit: number): Promise<string>;
    json<Current>(limit: number, schema: Stored<Current, unknown>): Promise<Current>;
    json<FileSchema extends Schema>(limit: number, schema: FileSchema): Promise<Checked<FileSchema>>;
}
export declare class Tree implements Dir {
    #private;
    readonly root: Root;
    readonly path: string;
    constructor(root: Root, path: string, named: Named);
    get name(): string;
    place(at: Path<string>): void;
    within<Returned>(work: () => Returned): Returned;
    walk(suffix?: string): AsyncIterable<File>;
}
export declare const handle: (root: Root, path: string, kind: Kind, named: Named) => Handle;
export declare const tree: (root: Root, path: string, named: Named) => Tree;
export declare function listed(root: Root, directory: string, suffix: string, named: Named): (Handle & {
    stem: string;
})[];
export declare function directoryAt(root: Root, rel: string): string;
export declare function readBytes(file: Handle, limit: number): Uint8Array<ArrayBufferLike>;
export declare function textOf(file: Handle, bytes: Uint8Array): string;

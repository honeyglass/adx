import type { ExitCode } from './answer.ts';
import type { Program, Programs } from './program.ts';
import type { Mock, Network } from './remote.ts';
export type Token = {
    kind: 'option';
    name: string;
    rawName: string;
    value?: string;
    inlineValue?: boolean;
} | {
    kind: 'positional';
    value: string;
} | {
    kind: 'option-terminator';
};
export type Piped = {
    text: string;
} | {
    utf8: false;
} | null;
export type Stdin = () => Promise<Piped>;
export type Entry = 'file' | 'directory' | 'link' | 'other';
export interface Disk {
    isAbsolute(path: string): boolean;
    fileURLToPath(url: URL): string | undefined;
    join(directory: string, rel: string): string;
    parent(path: string): string;
    real(path: string): string | undefined;
    within(path: string, directory: string): boolean;
    relative(directory: string, path: string): string;
    entry(path: string): Entry | undefined;
    readLink(path: string): string;
    read(path: string, limit: number): Uint8Array | undefined;
    names(directory: string): string[];
    mode(path: string): number;
    size(path: string): number;
    makeDirectory(path: string, mode: number): void;
    removeDirectory(path: string): void;
    stage(path: string, bytes: Uint8Array, mode: number): string;
    move(from: string, to: string): void;
    remove(path: string): void;
    encode(text: string): Uint8Array;
    decode(bytes: Uint8Array): string | undefined;
}
export interface Scope {
    run<Returned>(key: object, value: unknown, work: () => Promise<Returned>): Promise<Returned>;
    get(key: object): unknown;
}
export type Surroundings = {
    readonly env: Readonly<Record<string, string | undefined>>;
    readonly home: string;
    readonly cwd: string;
    readonly disk: Disk;
    readonly scope: Scope;
    readonly network: Network;
    readonly programs: Programs;
    readonly mocks?: readonly Mock[];
    readonly real?: readonly Program[];
    readonly confined?: string;
    readonly seeded?: readonly string[];
};
export type Around = Surroundings & {
    readonly tokens: readonly Token[];
    readonly tty: boolean;
    readonly stdin: Stdin;
};
export type Maybe<Value> = Value | Promise<Value>;
export declare const isArray: (value: unknown) => value is readonly unknown[];
export declare const isRecord: (value: unknown) => value is Record<string, unknown>;
export interface Ran {
    readonly exitCode: ExitCode;
    readonly stdout: string;
    readonly stderr: string;
}

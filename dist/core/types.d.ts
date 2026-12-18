/**
 * What one call gets from its surroundings and what it leaves, and two shapes every feature meets:
 * a value or the promise of one, and an object of keys.
 *
 * Token: one word of the arguments, as util.parseArgs reads it in its lenient mode.
 * Piped, Stdin: what is piped in, and its read.
 * Disk, Entry: the port to the file system, and what stands at a path.
 * Scope: the port that keeps the values of a call across its awaits, each under its key.
 * Surroundings, Around: the variables, the home directory, the working directory, the disk, the
 * network and the programs of a call, and with them its tokens, whether stdout is a terminal, and stdin.
 * Ran: the exit code and what the call wrote to stdout and stderr; the test kit's run answers it.
 * Maybe, isRecord: a value or the promise of one, as a function of the author answers, and
 * whether a value is an object of keys, no list, as a tool without types may give anything.
 *
 * main() takes them from Node, and run() from its options, so both go through one call. Only
 * node/ reads the arguments with util.parseArgs; the call gets its tokens, and checks each itself.
 *
 * @example const ran = await call(spec, { tokens: tokensOf(['greet']), tty: false, stdin });
 */
import type { ExitCode } from './answer.ts';
import type { Program, Programs } from './program.ts';
import type { Mock, Network } from './remote.ts';
/** An option without `=` has no value; the word after it, if any, is a positional of its own. */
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
/**
 * The text piped in, cut one character past STDIN_LIMIT, so a longer one shows past the limit;
 * `utf8: false` for bytes that are no UTF-8; null when stdin is a terminal.
 */
export type Piped = {
    text: string;
} | {
    utf8: false;
} | null;
/** Read only for `--input -`, so a call that does not name stdin never waits on it. */
export type Stdin = () => Promise<Piped>;
/** What stands at a path, its last link not followed. */
export type Entry = 'file' | 'directory' | 'link' | 'other';
/**
 * Synchronous, since `files.write` answers at once and `exists` is a property. A path is absolute;
 * `rel` is relative, with `/` between its parts. A system error is thrown as Node raised it.
 */
export interface Disk {
    isAbsolute(path: string): boolean;
    /** The path a file URL names on this system; undefined for a URL that names none. */
    fileURLToPath(url: URL): string | undefined;
    /** Normalized: no part of an absolute path is `.` or `..`. */
    join(directory: string, rel: string): string;
    parent(path: string): string;
    /** Every link followed; undefined when nothing stands there. */
    real(path: string): string | undefined;
    /** Whether the path is the directory or lies below it. */
    within(path: string, directory: string): boolean;
    /** The path below the directory it lies in, with `/` between its parts; `` for the directory. */
    relative(directory: string, path: string): string;
    /** Undefined when nothing stands there. */
    entry(path: string): Entry | undefined;
    /** The path a link holds, as it holds it: absolute, or relative to the directory of the link. */
    readLink(path: string): string;
    /** Opens no link; undefined when the file holds more than `limit` bytes. */
    read(path: string, limit: number): Uint8Array | undefined;
    /** The names in a directory, sorted. */
    names(directory: string): string[];
    mode(path: string): number;
    /** The size in bytes, a final link followed. */
    size(path: string): number;
    makeDirectory(path: string, mode: number): void;
    /** Removes an empty directory. */
    removeDirectory(path: string): void;
    /**
     * A temporary file beside the path, whole and on disk; it answers the temporary path. A system
     * error names the path, never the temporary file.
     */
    stage(path: string, bytes: Uint8Array, mode: number): string;
    /** A system error names `to`, the path the caller knows. */
    move(from: string, to: string): void;
    remove(path: string): void;
    /** Text as a file holds it, in UTF-8. */
    encode(text: string): Uint8Array;
    /** The text of a file's bytes, a byte order mark kept; undefined for bytes that are no UTF-8. */
    decode(bytes: Uint8Array): string | undefined;
}
/**
 * The values one call keeps across its awaits, such as its roots, so two calls in one process,
 * as two tests that run at once, never read each other's. Each feature keeps its own under a key.
 */
export interface Scope {
    /** Runs the work with the value under the key, beside the values the call holds already. */
    run<Returned>(key: object, value: unknown, work: () => Promise<Returned>): Promise<Returned>;
    /** The value under the key in the call that runs, or undefined. */
    get(key: object): unknown;
}
export type Surroundings = {
    readonly env: Readonly<Record<string, string | undefined>>;
    /** The directory `~` names. */
    readonly home: string;
    readonly cwd: string;
    readonly disk: Disk;
    readonly scope: Scope;
    readonly network: Network;
    readonly programs: Programs;
    /**
     * The mocks of a test, which answer in place of the servers of their remotes and of the
     * programs the tool declares.
     */
    readonly mocks?: readonly Mock[];
    /** The programs a test lets really run; under the kit any other needs a mock. */
    readonly real?: readonly Program[];
    /**
     * The scratch directory of a test, which no root leaves: a root at an absolute place of its own
     * lies in it, and a marker is looked for no higher, nor above a working directory the test
     * names.
     */
    readonly confined?: string;
    /** The roots a test seeded, by name: a call that moves one finds no seed there. */
    readonly seeded?: readonly string[];
};
export type Around = Surroundings & {
    readonly tokens: readonly Token[];
    readonly tty: boolean;
    readonly stdin: Stdin;
};
/** What a function of the author answers: the value, or a promise of it. */
export type Maybe<Value> = Value | Promise<Value>;
/** An object whose keys adx reads; a list is none, and neither is null. */
export declare const isRecord: (value: unknown) => value is Record<string, unknown>;
export interface Ran {
    readonly exitCode: ExitCode;
    /** What the call wrote to stdout. */
    readonly stdout: string;
    /** What the call wrote to stderr. */
    readonly stderr: string;
}

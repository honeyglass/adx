/**
 * The types of remotes, as proto/adx/index.d.ts declares them, and the port to the network.
 *
 * Remote, Request, Auth: a server a tool talks to, or the open web, a request that changes
 * something, its token.
 * Act, Fake, RemoteFake, ProgramFake: the send of `apply`, a fake of a test, and its two forms.
 * Network, Address, Outgoing, Incoming, Unreached, NotPublic: the port a remote reaches a server
 * through, an address as it reads one, a request as it leaves the program, the answer of the
 * server, a request that got no whole answer, and one to a name with no public address.
 * noFakeLead, kitMark: how the refusal of a request the test kit's closed network stops begins,
 * and how it ends, with the kit's token, so the kit tells it from a refusal a program prints.
 * KIT_TOKEN: the token a request carries under the kit, whatever the variable holds.
 *
 * The types stand in core/, since command/ types `apply` with Act and invoke with Fake, and
 * remote/ makes the values. An Incoming has a status and headers, so status() and the guide's
 * table of unmapped errors read it as an HTTP answer when a refusal keeps it as its cause.
 *
 * @example const ticket = await act.send('the new ticket', api.post(path, data), Ticket);
 */
import type { Observable } from 'rxjs';
import type { z } from 'zod';
import type { Program } from './program.ts';
type Path = readonly (string | number)[];
type Query = Record<string, string | number | undefined>;
/** Maps a status to the value `get` answers for it, such as `{ 404: undefined }`. */
type On = {
    readonly [status: number]: unknown;
};
export interface Request {
    readonly method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
}
type PathGet = <S extends z.ZodType, const O extends On = {}>(path: Path, answer: S, options?: {
    query?: Query;
    on?: O;
}) => Promise<z.output<S> | O[keyof O]>;
interface AddressGet {
    (address: string, answer: 'bytes', options: {
        at: string;
    }): Promise<Uint8Array>;
    (address: string, answer: 'text', options: {
        at: string;
    }): Promise<string>;
}
/**
 * A send of a server remote; `unknown` on a public one and on `Remote` alone, which may be either,
 * so nothing is called on it. Not `never`: it vanishes in a union with a server remote's send and
 * passes for any function. The brackets keep `boolean` from splitting into its two.
 */
type Send<Public extends boolean, Args extends unknown[]> = [Public] extends [false] ? (...args: Args) => Request : unknown;
/**
 * `out`: each form passes for `Remote`, and `Remote` passes for neither, which the compiler cannot
 * tell from the conditional members alone.
 */
export interface Remote<out Public extends boolean = boolean> {
    get: [Public] extends [true] ? AddressGet : [Public] extends [false] ? PathGet : unknown;
    post: Send<Public, [path: Path, body: unknown]>;
    put: Send<Public, [path: Path, body: unknown]>;
    patch: Send<Public, [path: Path, body: unknown]>;
    delete: Send<Public, [path: Path]>;
}
export interface Auth {
}
export interface Act {
    send<S extends z.ZodType>(label: string, request: Request, answer: S): Promise<z.output<S>>;
}
export type RemoteFake = {
    readonly remote: Remote;
};
export type ProgramFake = {
    readonly program: Program;
};
/** The fake of a remote, or of a program a tool declares (decision 106). */
export type Fake = RemoteFake | ProgramFake;
/** The parts of an address the WHATWG URL parser reads, the one fetch reads too. */
export type Address = {
    readonly href: string;
    readonly protocol: string;
    readonly origin: string;
    /** The host name with the port, when it is not the default one of the scheme. */
    readonly host: string;
    readonly hostname: string;
    readonly username: string;
    readonly password: string;
    readonly pathname: string;
    readonly search: string;
    readonly hash: string;
};
/**
 * `limit` is the most bytes of answer the request reads; `timeout` is in milliseconds. A request
 * that is `public` connects only to a public address: its host, or one its name resolves to.
 */
export type Outgoing = {
    readonly url: string;
    readonly method: string;
    readonly headers: Readonly<Record<string, string>>;
    readonly body?: string;
    readonly timeout: number;
    readonly limit: number;
    readonly public: boolean;
};
/**
 * The body: its bytes as the network read them, a text a fake gave, past the limit, or unread,
 * in an encoding adx does not read, named as the server wrote it.
 */
export type Incoming = {
    readonly status: number;
    readonly headers: Readonly<Record<string, string>>;
    readonly body: {
        bytes: Uint8Array;
    } | {
        text: string;
    } | {
        tooLarge: true;
    } | {
        encoding: string;
    };
};
/** Any error the network raised before a whole answer came, kept whole as it was raised. */
export type Unreached = {
    readonly unreached: unknown;
};
/** A public request to a host none of whose addresses is public: nothing was sent. */
export type NotPublic = {
    readonly notPublic: string;
};
/** A redirect is answered, never followed. */
export interface Network {
    /** Undefined for a text that is no address, read against `base` when it is relative. */
    parse(url: string, base?: string): Address | undefined;
    /** Undefined for a host that is a name, not an address, as the parser writes the host. */
    isPublic(host: string): boolean | undefined;
    /** The text of UTF-8 bytes, or undefined for bytes that are no UTF-8. */
    decode(bytes: Uint8Array): string | undefined;
    /** The UTF-8 bytes of a text. */
    encode(text: string): Uint8Array;
    /** Cold: each subscription sends once, and an unsubscribe before the answer aborts the request. */
    send(request: Outgoing): Observable<Incoming | Unreached | NotPublic>;
}
/** @returns the start of the message of a request to the remote that no fake answers */
export declare const noFakeLead: (name: string) => string;
/** @returns the end of that message, with the token the kit closed the network with */
export declare const kitMark: (token: string) => string;
/**
 * The token every request carries under ADX_FAKES_ONLY, in place of the one of its variable: a
 * program cannot tell the kit from a caller posing as it, so no secret leaves (decision 89).
 */
export declare const KIT_TOKEN = "adx-kit-token";
export {};

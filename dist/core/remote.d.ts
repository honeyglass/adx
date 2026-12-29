import type { Checked, Schema, Unmixed } from './command.schema.ts';
import type { Program } from './program.ts';
type Path = readonly (string | number)[];
type Query = Record<string, string | number | undefined>;
export type On = {
    readonly [status: number]: unknown;
};
export interface Request {
    readonly method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
}
type PathGet = <ResponseSchema extends Schema, const Statuses extends On = {}>(path: Path, schema: ResponseSchema & Unmixed<ResponseSchema>, options?: {
    query?: Query;
    on?: Statuses;
}) => Promise<Checked<ResponseSchema> | Statuses[keyof Statuses]>;
interface UrlGet {
    (url: string, responseType: 'bytes', options: {
        at: string;
    }): Promise<Uint8Array>;
    (url: string, responseType: 'text', options: {
        at: string;
    }): Promise<string>;
}
type Send<Public extends boolean, Args extends unknown[]> = [Public] extends [false] ? (...args: Args) => Request : unknown;
export interface Remote<out Public extends boolean = boolean> {
    get: [Public] extends [true] ? UrlGet : [Public] extends [false] ? PathGet : unknown;
    post: Send<Public, [path: Path, body: unknown]>;
    put: Send<Public, [path: Path, body: unknown]>;
    patch: Send<Public, [path: Path, body: unknown]>;
    delete: Send<Public, [path: Path]>;
}
export interface Auth {
}
export interface Act {
    send<ResponseSchema extends Schema, const Statuses extends On = {}>(label: string, request: Request, schema: ResponseSchema & Unmixed<ResponseSchema>, options?: {
        on?: Statuses;
    }): Promise<Checked<ResponseSchema> | Statuses[keyof Statuses]>;
}
export type RemoteMock = {
    readonly remote: Remote;
};
export type ProgramMock = {
    readonly program: Program;
};
export type Mock = RemoteMock | ProgramMock;
export type Address = {
    readonly href: string;
    readonly protocol: string;
    readonly origin: string;
    readonly host: string;
    readonly hostname: string;
    readonly username: string;
    readonly password: string;
    readonly pathname: string;
    readonly search: string;
    readonly hash: string;
};
export type Outgoing = {
    readonly what: string;
    readonly url: string;
    readonly method: string;
    readonly headers: Readonly<Record<string, string>>;
    readonly body?: string;
    readonly timeout: number;
    readonly limit: number;
    readonly public: boolean;
};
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
export type Unreached = {
    readonly unreached: unknown;
};
export type NotPublic = {
    readonly notPublic: string;
};
export interface Network {
    parse(url: string, base?: string): Address | undefined;
    isPublic(host: string): boolean | undefined;
    decode(bytes: Uint8Array): string | undefined;
    encode(text: string): Uint8Array;
    send(request: Outgoing, signal: AbortSignal): Promise<Incoming | Unreached | NotPublic>;
}
export declare const timeoutError: () => DOMException;
export declare const noMockLead: (name: string) => string;
export declare const kitMark: (token: string) => string;
export declare function publicAddressOf(address: string, network: Network, place: {
    at: readonly [string, ...Path];
    from: string | undefined;
}): string;
export declare const withoutUser: (address: Address) => string;
export {};

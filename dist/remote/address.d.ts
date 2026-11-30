import type { Auth, Issue, Network, Remote } from '../core/index.ts';
type Env = Readonly<Record<string, string | undefined>>;
type Query = Readonly<Record<string, string | number | undefined>>;
/** Every key a tool may give, read as given, so the start refuses a mix of the two forms. */
export type Given = {
    [K in 'as' | 'url' | 'auth' | 'public' | 'redirects' | 'seconds' | 'bytes']?: unknown;
};
/** `url` is '' for a public remote; a limit left out holds adx's own. */
export type Server = {
    name: string;
    as: string;
    url: string;
    auth: Auth | undefined;
    public: boolean;
    seconds: number;
    bytes: number;
    redirects: number;
    given: Given;
};
export declare function envUrl(variable: string, fallback: string, hosts?: readonly string[]): string;
export declare function bearer(variable: string): Auth;
/** Keeps what a remote is beside it, so the remote has the members its declaration names. */
export declare function made(remote: Remote, name: string, given: Given): void;
export declare const serverOf: (remote: Remote) => Server | undefined;
/** @returns each variable of the remote, with what it holds */
export declare function variablesOf(remote: Remote): {
    variable: string;
    does: string;
}[];
/** @returns the name the tool gave the remote, or undefined for a value remote() did not make */
export declare const nameOf: (remote: Remote) => string | undefined;
/** @returns the variable of envUrl() the remote reads its address from, or undefined */
export declare function urlVariableOf(remote: Remote): string | undefined;
/**
 * @param server - the remote that sends
 * @param env - the variables of the call
 * @param network - the parser of the call, the one its requests go through
 * @param path - the parts of the path below the address of the server
 * @param query - the query; an undefined value is left out
 * @param kit - whether the call runs under the test kit, whose own check decides where it sends
 * @returns the address, and the path below the server, as a fake matches it
 * @throws a refusal URL_NOT_ALLOWED for an address adx does not send to, DECLARATION for a
 * fallback or a fixed address of the tool that is none
 */
export declare function addressOf(server: Server, env: Env, network: Network, path: readonly (string | number)[], query: Query, kit: boolean): {
    url: string;
    rel: string;
};
/**
 * @returns the token of the server, or undefined for a remote without one
 * @throws a refusal ENV_MISSING for a variable that is not set or holds no token
 */
export declare function tokenOf(server: Server, env: Env): string | undefined;
/**
 * @param remote - a remote the tool lists
 * @param network - the parser of the call
 * @returns one DECLARATION issue for a remote no remote() made, a fallback or a fixed address
 * that adx does not send to or that would carry the token over plain http beyond the machine,
 * a listed host that is no host as the parser writes it, and an auth no bearer() made
 */
export declare function setupIssuesOf(remote: Remote, network: Network): Issue[];
/**
 * The address of one hop of a public remote, checked by its text: the address the host writes
 * cannot change, while a name is checked where the request connects.
 *
 * The address a redirect led on to is the server's text, so its message names the first request
 * as its fixed part and quotes the address after it (decision 100).
 *
 * @param address - the whole address a field of the call named, or one a redirect led to
 * @param network - the parser of the call, and its definition of a public address
 * @param place - the field that named the address, where the refusal stands, and the first
 * request of a redirect, such as `GET https://jobs.example.com/1 of the web`
 * @returns the address as the parser writes it, without its fragment, which is never sent
 * @throws a refusal URL_NOT_ALLOWED at the field for an address a public remote does not read
 */
export declare function publicAddressOf(address: string, network: Network, place: {
    at: string;
    from: string | undefined;
}): string;
/**
 * The check of a call before it writes a file, so a send that cannot leave refuses first.
 *
 * @throws as addressOf and tokenOf do for the address and the token of the server
 */
export declare function ready(server: Server, env: Env, network: Network, kit: boolean): void;
export {};

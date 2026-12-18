import type { Auth, Issue, Network, Remote } from '#core';
type Env = Readonly<Record<string, string | undefined>>;
type Query = Readonly<Record<string, string | number | undefined>>;
/** Every key a tool may give, read as given, so the start refuses a mix of the two forms. */
export type Given = {
    [Key in 'label' | 'url' | 'auth' | 'public' | 'redirects' | 'timeout' | 'bytes']?: unknown;
};
/**
 * `url` is '' for a public remote; a limit left out holds adx's own.
 *
 * Each limit of a remote is a positive whole number up to adx's own.
 */
export type Server = {
    name: string;
    label: string;
    url: string;
    auth: Auth | undefined;
    public: boolean;
    timeout: number;
    bytes: number;
    redirects: number;
    given: Given;
};
/**
 * The URL from a variable, as a text that stands for the variable until a call reads it.
 *
 * Nothing is read when a remote is made: its file loads before any call, and each call has its
 * own variables. An agent can set a variable per call, and the token goes with every request, so
 * the URL from a variable names the host of the fallback or one the tool lists, an allow-list by
 * the host as the parser writes it, port and all. Under the test kit, its own check stands in its
 * place: a request reaches only a mock the kit started.
 */
export declare function envUrl(variable: string, fallback: string, hosts?: readonly string[]): string;
export declare function bearer(variable: string): Auth;
/** Keeps what a remote is beside it, so the remote has the members its declaration names. */
export declare function made(remote: Remote, name: string, given: Given): void;
export declare const serverOf: (remote: Remote) => Server | undefined;
/** @returns each variable of the remote, with what it holds */
export declare function variablesOf(remote: Remote): {
    variable: string;
    description: string;
}[];
/** @returns the name the tool gave the remote, or undefined for a value remote() did not make */
export declare const nameOf: (remote: Remote) => string | undefined;
/** @returns the variable of envUrl() the remote reads its URL from, or undefined */
export declare function urlVariableOf(remote: Remote): string | undefined;
/**
 * The URL of one request, which goes out only when the parser reads it back as adx built it.
 *
 * The parser is the WHATWG one, which fetch reads with, so each value stays one part of the path
 * or the query, and none leaves the URL of the server. A value that is no well-formed text, such
 * as a lone surrogate, has no encoding, so it is refused there too.
 *
 * @param server - the remote that sends
 * @param env - the variables of the call
 * @param network - the parser of the call, the one its requests go through
 * @param path - the parts of the path below the URL of the server
 * @param query - the query; an undefined value is left out
 * @param kit - whether the call runs under the test kit, whose own check decides where it sends
 * @returns the URL, and the path below the server, as a mock matches it
 * @throws a refusal URL_NOT_ALLOWED for a URL adx does not send to, DECLARATION for a
 * fallback or a fixed URL of the tool that is none
 */
export declare function addressOf(server: Server, env: Env, network: Network, path: readonly (string | number)[], query: Query, kit: boolean): {
    url: string;
    rel: string;
};
/**
 * The token of a server, a header, so it holds visible ASCII only.
 *
 * @returns the token of the server, or undefined for a remote without one
 * @throws a refusal ENV_MISSING for a variable that is not set or holds no token
 */
export declare function tokenOf(server: Server, env: Env): string | undefined;
/**
 * @param remote - a remote the tool lists
 * @param network - the parser of the call
 * @returns one DECLARATION issue for a remote no remote() made, a fallback or a fixed URL
 * that adx does not send to or that would carry the token over plain http beyond the machine,
 * a listed host that is no host as the parser writes it, and an auth no bearer() made
 */
export declare function setupIssuesOf(remote: Remote, network: Network): Issue[];
/**
 * The check of a call before it writes a file, so a send that cannot leave refuses first.
 *
 * @throws as addressOf and tokenOf do for the URL and the token of the server
 */
export declare function ready(server: Server, env: Env, network: Network, kit: boolean): void;
export {};

import type { LookupFunction } from 'node:net';
/**
 * @param host - a host as the WHATWG parser writes it, an IPv6 address in brackets
 * @returns whether it is a public address, or undefined for a name
 */
export declare function isPublic(host: string): boolean | undefined;
/** Raised where a public request connects, before anything is sent. */
export declare class NoPublicAddress extends Error {
    readonly host: string;
    constructor(host: string);
}
/**
 * The lookup of a public request: the first public address of the name, or NoPublicAddress.
 *
 * Node calls it with `all` when it tries several addresses in turn, and wants one address
 * otherwise; both get only public ones.
 */
export declare const publicLookup: LookupFunction;

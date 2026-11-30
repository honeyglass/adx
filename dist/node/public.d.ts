/**
 * Which IP addresses are public: the ones a public remote may connect to (decision 99).
 *
 * isPublic: whether a host is a public address, or undefined for a host that is a name.
 * NoPublicAddress, publicLookup, resolveAll: the error of a name with no public address, the
 * lookup through a resolver that raises it where a request connects, and Node's resolver.
 *
 * IPv6 is an allow-list: only global unicast, 2000::/3 of the IANA IPv6 Address Space registry,
 * minus the blocks of the IANA IPv6 Special-Purpose Address Registry inside it. So a mapped
 * IPv4 address, NAT64, a unique local or a link-local address lies outside and is refused. IPv4
 * has no such prefix, so its blocks that are not public are a definition: every block of the
 * IANA IPv4 Special-Purpose Address Registry, whatever its "Globally Reachable" column says,
 * and 224.0.0.0/4 of the IANA IPv4 Multicast Address Space Registry. A name is resolved where
 * the request connects, so the address that is checked is the one connected to.
 *
 * @example const options = { lookup: publicLookup(resolveAll) }; // of https.request
 */
import type { LookupAddress } from 'node:dns';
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
type Resolve = (host: string) => Promise<LookupAddress[]>;
/** Every address of a name, in the order the system gives them. */
export declare const resolveAll: Resolve;
/**
 * The lookup of a public request: the first public address of the name, or NoPublicAddress.
 *
 * Node calls it with `all` when it tries several addresses in turn, and wants one address
 * otherwise; both get only public ones.
 *
 * @param resolve - every address of a name, from the system or from a test
 * @returns the lookup Node calls where the request connects
 */
export declare const publicLookup: (resolve: Resolve) => LookupFunction;
export {};

import type { LookupAddress } from 'node:dns';
import type { LookupFunction } from 'node:net';
export declare function isPublic(host: string): boolean | undefined;
export declare class NoPublicAddress extends Error {
    readonly host: string;
    constructor(host: string);
}
export type Resolve = (host: string) => Promise<LookupAddress[]>;
export declare const resolveAll: Resolve;
export declare const publicLookup: (resolve: Resolve) => LookupFunction;

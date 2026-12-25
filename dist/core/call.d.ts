import { RefusalError } from '@honeyglass/utils/ts';
import type { Scope } from './types.ts';
export declare function entered<Returned>(scope: Scope, key: object, value: unknown, work: () => Promise<Returned>): Promise<Returned>;
export declare const valueOf: (key: object) => unknown;
export declare const refusing: <Returned>(work: () => Promise<Returned>) => Promise<Returned>;
export declare function holdIfRefusing(): void;
export declare function hasHeld(): boolean;
export declare function throwIfHeld(): void;
declare class Held extends RefusalError {
    constructor();
}
export declare const isHeld: (error: unknown) => error is Held;
export {};

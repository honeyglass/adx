/**
 * The values of the call that runs, which a feature reads without a call at hand.
 *
 * entered, valueOf: runs work of a call with a value under a key, and the value of the call now.
 * refusing, holdIfRefusing: runs work while a refusal is answered, and holds back a request made
 * meanwhile, so a refusal never sends one.
 * hasHeld, throwIfHeld, isHeld: whether a request of the call was held back, a throw for it while a
 * refusal is answered, and whether an error is that of a request held back.
 *
 * A handler reads a file or a server through a value it imported, such as home.file(...) or
 * api.get(...), with no call at hand, so each call keeps its values in the store of its
 * surroundings, which survives its awaits: two calls at once, such as two run() of a test, each
 * read their own. A block lasts for the work it wraps only, so a request outside it goes out.
 *
 * @example return entered(call.scope, Located, call, work);
 */
import { RefusalError } from '@honeyglass/utils/ts';
import type { Scope } from './types.ts';
/**
 * @param scope - the store of the call's surroundings
 * @param key - the key the feature reads its value by
 * @param value - the value of this call
 * @param work - the call, which reads the value
 * @returns what the work answers; its error is thrown as it came
 */
export declare function entered<Returned>(scope: Scope, key: object, value: unknown, work: () => Promise<Returned>): Promise<Returned>;
/** @returns the value under the key in the call that runs, or undefined */
export declare const valueOf: (key: object) => unknown;
/**
 * @param work - the part of a call that answers a refusal
 * @returns what the work answers, while every remote of the call is blocked
 */
export declare const refusing: <Returned>(work: () => Promise<Returned>) => Promise<Returned>;
/**
 * The one place that holds a request back, so none is held back without its record.
 *
 * The hold is recorded here, not read from the error it throws: code of an author asked for the
 * request, and may catch that error and answer as if a server had. The record is one for the whole
 * call: a module of the author may share one request between sources, so a hold in one of them says
 * nothing about which others it reaches. The record of each outer call is marked too, since a
 * source may call another command.
 *
 * @throws the refusal of the request, while a refusal is answered
 */
export declare function holdIfRefusing(): void;
/** @returns whether a request of the call that runs, or of a call inside it, was held back */
export declare function hasHeld(): boolean;
/**
 * It throws in no live call, which can ask the server itself.
 *
 * @throws the refusal of a request held back, while a refusal is answered and once the call that
 * runs held one back
 */
export declare function throwIfHeld(): void;
/** A request that the block held back; the source that asked for it cannot tell its response. */
declare class Held extends RefusalError {
    constructor();
}
export declare const isHeld: (error: unknown) => error is Held;
export {};

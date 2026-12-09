/**
 * The one file of remote/ that imports RxJS: the tries, the hops and the pauses of a request.
 *
 * tries: the first try that is not busy, or the last one, each after its pause.
 * timed: each try's response with the milliseconds from the start of that try.
 * mergeMap: a request that goes on with the request its response leads to.
 * defer, once, timer: a request made anew for each subscription, one that answers a value at
 * once, and a pause of some milliseconds.
 * timeoutError: the error of a request past its time, as the network's timeout raises it.
 *
 * Each function translates one step into RxJS and decides nothing: how often and after which
 * pause a read is tried again, what is busy, and where a redirect leads, exchange.ts and line.ts
 * decide. A function that translates one function of RxJS keeps its name.
 *
 * @example return tries(oneTry, { count: RETRIES + 1, pause, busy: ({ response }) => isBusy(response, on) });
 */
import * as rxjs from 'rxjs';
import type { Observable } from 'rxjs';
/**
 * Each subscription of `oneTry` is one try; the pause before a further try is an Observable,
 * whose first value ends the wait.
 *
 * @param oneTry - one try, sent anew for each subscription
 * @param options - how many tries at most, the pause before each further try by its number, and
 * whether a try's value asks for another
 * @returns the first value that is not busy, or the value of the last try
 */
export declare function tries<T>(oneTry: Observable<T>, options: {
    count: number;
    pause: (count: number) => Observable<unknown>;
    busy: (value: T) => boolean;
}): rxjs.Observable<T>;
/** @returns each subscription of the request, made anew, with its milliseconds from its start */
export declare const timed: <T>(request: () => Observable<T>) => rxjs.Observable<{
    response: T;
    ms: number;
}>;
/** @returns the request, which goes on with the request `next` makes of each of its responses */
export declare const mergeMap: <T, U>(request: Observable<T>, next: (response: T) => Observable<U>) => rxjs.Observable<U>;
/** @returns a request that `make` makes anew for each subscription, from a request or a promise */
export declare const defer: <T>(make: () => Observable<T> | Promise<T>) => rxjs.Observable<T>;
/** @returns a request that answers the value at once, and sends nothing */
export declare const once: <T>(value: T) => rxjs.Observable<T>;
/** @returns a request that answers after `ms` milliseconds */
export declare const timer: (ms: number) => rxjs.Observable<0>;
/** @returns the error RxJS's timeout raises, which core/ tells by its name */
export declare const timeoutError: () => rxjs.TimeoutError<unknown, unknown>;

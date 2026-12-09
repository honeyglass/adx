/**
 * The one file of node/ that imports RxJS: a request of the network as a cold Observable.
 *
 * observable: a request that starts once per subscription, with what it answers through.
 * timeout: the request, failed by a timeout when no response comes in time.
 * caughtAs: the request, whose error becomes a value.
 *
 * Each function translates one step into RxJS and decides nothing: when a request times out, and
 * which value an error becomes, network.ts decides. A function that translates one function of
 * RxJS keeps its name.
 *
 * @example return caughtAs(timeout(answer, request.timeout), error => ({ unreached: error }));
 */
import * as rxjs from 'rxjs';
import type { Observable } from 'rxjs';

/**
 * A request answers once: a value ends it, and so does an error. What `start` returns runs when
 * the subscription ends before that, such as by a timeout, and aborts the request.
 *
 * @param start - sends the request, with `respond` for its value and `fail` for its error
 * @returns the request, which `start` sends anew for each subscription
 */
export const observable = <T>(
  start: (respond: (value: T) => void, fail: (error: unknown) => void) => (() => void) | void,
) =>
  new rxjs.Observable<T>(subscriber => {
    const respond = (value: T) => {
      subscriber.next(value);
      subscriber.complete();
    };
    return start(respond, error => subscriber.error(error));
  });

/**
 * The timeout unsubscribes, which runs the teardown of the request; its error is RxJS's
 * TimeoutError, which core/ tells by its name.
 *
 * @param request - the request, sent once per subscription
 * @param ms - how long the first value may take
 * @returns the request, which errs when no value came within `ms`
 */
export const timeout = <T>(request: Observable<T>, ms: number) =>
  request.pipe(rxjs.timeout({ first: ms }));

/**
 * @param request - the request, sent once per subscription
 * @param made - the value an error of the request becomes
 * @returns the request, whose error ends it with that value
 */
export const caughtAs = <T, U>(request: Observable<T>, made: (error: unknown) => U) =>
  request.pipe(rxjs.catchError((error: unknown) => rxjs.of(made(error))));

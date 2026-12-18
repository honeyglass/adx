/**
 * The one file of remote/ that imports RxJS: the tries, the hops and the pauses of a request.
 *
 * Observable, lastValueFrom: a cold request, RxJS's type, and its last value awaited.
 * abortable: a send of the network as a cold request, which an unsubscribe aborts.
 * tries: the first try that is not busy, or the last one, each after its pause.
 * timed: each try's response with the milliseconds from the start of that try.
 * mergeMap: a request that goes on with the request its response leads to.
 * defer, once, timer: a request made anew for each subscription, one that answers a value at
 * once, and a pause of some milliseconds.
 *
 * Each function translates one step into RxJS and decides nothing: how often and after which
 * pause a read is tried again, what is busy, and where a redirect leads, exchange.ts and line.ts
 * decide. A function that translates one function of RxJS keeps its name.
 *
 * @example return tries(oneTry, { count: RETRIES + 1, pause, busy: ({ response }) => isBusy(response, on) });
 */
import * as rxjs from 'rxjs';

export type Observable<Value> = rxjs.Observable<Value>;

/**
 * @param request - a cold request, which this subscribes to
 * @returns the last value the request gives, which rejects with its error or when it gives none
 */
export const lastValueFrom = <Value>(request: Observable<Value>) => rxjs.lastValueFrom(request);

/**
 * Each subscription sends anew, with a signal of its own; its end aborts that signal, so an
 * unsubscribe before the answer ends the send, and one after it changes nothing.
 *
 * @param send - one send, which the signal aborts
 * @returns the request, which answers what the send answers
 */
export const abortable = <Value>(send: (signal: AbortSignal) => Promise<Value>) =>
  rxjs.defer(() => {
    const controller = new AbortController();
    return rxjs.from(send(controller.signal)).pipe(rxjs.finalize(() => controller.abort()));
  });

/**
 * Each subscription of `oneTry` is one try; the pause before a further try is an Observable,
 * whose first value ends the wait.
 *
 * @param oneTry - one try, sent anew for each subscription
 * @param options - how many tries at most, the pause before each further try by its number, and
 * whether a try's value asks for another
 * @returns the first value that is not busy, or the value of the last try
 */
export function tries<Value>(
  oneTry: Observable<Value>,
  options: {
    count: number;
    pause: (count: number) => Observable<unknown>;
    busy: (value: Value) => boolean;
  },
) {
  return oneTry.pipe(
    rxjs.repeat({ count: options.count, delay: options.pause }),
    rxjs.takeWhile(options.busy, true),
    rxjs.last(),
  );
}

/** @returns each subscription of the request, made anew, with its milliseconds from its start */
export const timed = <Value>(request: () => Observable<Value>) =>
  rxjs.defer(() => {
    const started = Date.now();
    return request().pipe(rxjs.map(response => ({ response, ms: Date.now() - started })));
  });

/** @returns the request, which goes on with the request `next` makes of each of its responses */
export const mergeMap = <Value, Mapped>(
  request: Observable<Value>,
  next: (response: Value) => Observable<Mapped>,
) => request.pipe(rxjs.mergeMap(response => next(response)));

/** @returns a request that `make` makes anew for each subscription, from a request or a promise */
export const defer = <Value>(make: () => Observable<Value> | Promise<Value>) => rxjs.defer(make);

/** @returns a request that answers the value at once, and sends nothing */
export const once = <Value>(value: Value) => rxjs.of(value);

/** @returns a request that answers after `ms` milliseconds */
export const timer = (ms: number) => rxjs.timer(ms);

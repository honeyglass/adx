import * as rxjs from 'rxjs';

export type Observable<Value> = rxjs.Observable<Value>;

export const lastValueFrom = <Value>(request: Observable<Value>) => rxjs.lastValueFrom(request);

export const abortable = <Value>(send: (signal: AbortSignal) => Promise<Value>) =>
  rxjs.defer(() => {
    const controller = new AbortController();
    return rxjs.from(send(controller.signal)).pipe(rxjs.finalize(() => controller.abort()));
  });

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

export const timed = <Value>(request: () => Observable<Value>) =>
  rxjs.defer(() => {
    const started = Date.now();
    return request().pipe(rxjs.map(response => ({ response, ms: Date.now() - started })));
  });

export const mergeMap = <Value, Mapped>(
  request: Observable<Value>,
  next: (response: Value) => Observable<Mapped>,
) => request.pipe(rxjs.mergeMap(response => next(response)));

export const defer = <Value>(make: () => Observable<Value> | Promise<Value>) => rxjs.defer(make);

export const once = <Value>(value: Value) => rxjs.of(value);

export const timer = (ms: number) => rxjs.timer(ms);

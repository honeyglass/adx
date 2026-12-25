import * as rxjs from 'rxjs';
export const lastValueFrom = (request) => rxjs.lastValueFrom(request);
export const abortable = (send) => rxjs.defer(() => {
    const controller = new AbortController();
    return rxjs.from(send(controller.signal)).pipe(rxjs.finalize(() => controller.abort()));
});
export function tries(oneTry, options) {
    return oneTry.pipe(rxjs.repeat({ count: options.count, delay: options.pause }), rxjs.takeWhile(options.busy, true), rxjs.last());
}
export const timed = (request) => rxjs.defer(() => {
    const started = Date.now();
    return request().pipe(rxjs.map(response => ({ response, ms: Date.now() - started })));
});
export const mergeMap = (request, next) => request.pipe(rxjs.mergeMap(response => next(response)));
export const defer = (make) => rxjs.defer(make);
export const once = (value) => rxjs.of(value);
export const timer = (ms) => rxjs.timer(ms);

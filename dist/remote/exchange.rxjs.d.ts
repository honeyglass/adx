import * as rxjs from 'rxjs';
export type Observable<Value> = rxjs.Observable<Value>;
export declare const lastValueFrom: <Value>(request: Observable<Value>) => Promise<Value>;
export declare const abortable: <Value>(send: (signal: AbortSignal) => Promise<Value>) => rxjs.Observable<Value>;
export declare function tries<Value>(oneTry: Observable<Value>, options: {
    count: number;
    pause: (count: number) => Observable<unknown>;
    busy: (value: Value) => boolean;
}): rxjs.Observable<Value>;
export declare const timed: <Value>(request: () => Observable<Value>) => rxjs.Observable<{
    response: Value;
    ms: number;
}>;
export declare const mergeMap: <Value, Mapped>(request: Observable<Value>, next: (response: Value) => Observable<Mapped>) => rxjs.Observable<Mapped>;
export declare const defer: <Value>(make: () => Observable<Value> | Promise<Value>) => rxjs.Observable<Value>;
export declare const once: <Value>(value: Value) => rxjs.Observable<Value>;
export declare const timer: (ms: number) => rxjs.Observable<0>;

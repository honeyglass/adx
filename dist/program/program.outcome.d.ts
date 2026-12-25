import type { RunResult } from '#core';
import type { Declared } from './declared.ts';
type Asked = {
    at: string;
    target: string;
    secrets: readonly string[];
};
export declare function targetOf(declared: Declared, asked: Asked, result: RunResult): Uint8Array;
export declare const missing: (declared: Declared, at: string) => import("#core").Refused<string>;
export declare const failing: (declared: Declared, at: string, message: string, cause?: unknown) => import("#core").Refused<string>;
export {};

import type { RunResult } from '../core/index.ts';
import type { Declared } from './declared.ts';
/** The field of the run, its file, and each text the message strikes out. */
type Asked = {
    at: string;
    output: string;
    secrets: readonly string[];
};
/**
 * @param declared - the program that ran
 * @param asked - where the run stands, the file it reads back, and what its message strikes out
 * @param result - what the port answered
 * @returns the bytes of the file the run left
 * @throws the refusal of the run: `failed` or `timeout` of the codes of the program,
 * SYSTEM_REFUSED for a step the system refused, DECLARATION for a place outside the directory of
 * the run or below another, which names the mock of the test when the place is one of its files
 */
export declare function outputOf(declared: Declared, asked: Asked, result: RunResult): Uint8Array;
/** @returns the refusal `missing` of a program that lies at none of its paths */
export declare const missing: (declared: Declared, at: string) => import("../core/refused.ts").Refused<string>;
/** @returns the refusal `failed` of the program, with the message of what failed */
export declare const failing: (declared: Declared, at: string, message: string, cause?: unknown) => import("../core/refused.ts").Refused<string>;
export {};

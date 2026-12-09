import type { Path } from './issue.ts';
export declare const invalidInput: import("./code.ts").Code;
export declare const missingValue: import("./code.ts").Code;
export declare const inputTooLarge: import("./code.ts").Code;
export declare const notInList: import("./code.ts").Code;
/**
 * An enum and a source of `values` both refuse a value with it, so both say it alike.
 *
 * @param path - the field, and the index of the value when the field holds a list
 * @param value - the value as the call gave it
 * @returns the issue, which names the value as JSON
 */
export declare const notInListAt: (path: Path<string>, value: unknown) => import("./issue.ts").Issue<string>;
export declare const fileNotFound: import("./code.ts").Code;
export declare const urlNotAllowed: import("./code.ts").Code;
export declare const storedInvalid: import("./code.ts").Code;
export declare const declaration: import("./code.ts").Code;
export declare const systemRefused: import("./code.ts").Code;
export declare const networkFailed: import("./code.ts").Code;
export declare const serverBusy: import("./code.ts").Code;
export declare const accessRefused: import("./code.ts").Code;
export declare const serverRefused: import("./code.ts").Code;
export declare const internalError: import("./code.ts").Code;

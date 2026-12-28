import { RefusalError } from '@honeyglass/utils/ts';
import type { Refusal } from '@honeyglass/utils/ts';
import type { Issue } from './issue.ts';
import type { Step } from './step.ts';
export declare class Refused<At extends string = string> extends RefusalError {
    readonly issues: readonly Issue<At>[];
    static [Symbol.hasInstance](value: unknown): value is Refused;
    constructor(r: Refusal, issues?: readonly Issue<At>[]);
}
export declare function refusedWith<At extends string>(issues: readonly [Issue<At>, ...Issue<At>[]], state: string, cause?: unknown): Refused<At>;
export declare function placedAnew<At extends string>(refused: Refused, issues: readonly [Issue<At>, ...Issue<At>[]], cause: unknown): Refused<At>;
export declare const refuse: <At extends string>(...issues: [Issue<At>, ...Issue<At>[]]) => Refused<At>;
export declare const withVerify: (error: object, step: Step) => undefined;
export declare const verifyOf: (error: unknown) => Step | undefined;
export type NamedFile = {
    label: string | undefined;
    path: string;
};
export declare const aboutText: (refused: Refused, ofFile: (file: NamedFile) => Refused) => Refused<string>;
export declare const aboutFile: (error: unknown, file: NamedFile) => unknown;

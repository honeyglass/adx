import type { Issue, Known, PossibleValue, Sourced } from '#core';
import type { Asker } from './ask.ts';
export declare function outside(command: Sourced, known: Known): Promise<Issue[]>;
export declare function judged(command: Sourced, known: Known, ask: Asker): Promise<{
    issues: Issue<string>[];
    needed: Map<string, string>;
    accepted: {
        [k: string]: unknown;
    };
    unknown: Set<string>;
}>;
export declare const needsRefused: (names: readonly string[], unknown: ReadonlySet<string>) => boolean;
export declare function isListed(value: unknown, values: readonly PossibleValue[]): boolean;

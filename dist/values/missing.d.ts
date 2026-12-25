import type { Issue, Known, Sourced } from '#core';
export declare function missingIssues(command: Sourced, needed: ReadonlyMap<string, string>, known: Known): Promise<Issue[]>;

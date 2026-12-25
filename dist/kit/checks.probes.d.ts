import type { Called } from './caller.ts';
import type { Known, Probing } from './probing.ts';
export type Probe = {
    name: string;
    next: string;
    example?: true;
    idle?: (known: Known) => string | undefined;
    unprobed?: (probing: Probing, known: Known) => string | undefined;
    calls?: (probing: Probing) => readonly Called[];
    findings: (probing: Probing, known: Known) => Promise<string[]>;
};
export declare const PROBES: readonly Probe[];
export declare const countOf: (count: number) => string;
export declare const quotedNames: (names: readonly string[]) => string;

import type { Scope } from './types.ts';
export declare const listing: <Returned>(scope: Scope, tool: {
    name: string;
    stored: readonly object[];
}, work: () => Promise<Returned>) => Promise<Returned>;
export declare function unlisted(kind: {
    name: string;
}, use: 'reads' | 'writes'): import("./refused.ts").Refused<never> | undefined;

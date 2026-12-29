import type { Answered, Runner } from '#command';
import type { Token } from '#core';
import type { ResolvedSpec } from './tool.ts';
export declare const ADX_CODES: import("#core").Code[];
export declare const namesSchema: (spec: ResolvedSpec, tokens: readonly Token[]) => boolean;
export declare function schemaAnswer(spec: ResolvedSpec, tokens: readonly Token[]): Answered;
export declare function schemaTargetOf(spec: ResolvedSpec, name: string): {
    schema: import("#core").Schema;
    runner?: undefined;
} | {
    runner: Runner;
    schema?: undefined;
} | undefined;
export declare const infoOf: (spec: ResolvedSpec) => {
    name: string;
    version: string;
    description: string;
    skill: string | null;
};
export declare const knows: (spec: ResolvedSpec) => (name: string) => boolean;
export declare function helpAnswer(runner: Runner): Answered;

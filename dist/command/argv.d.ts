import type { Issue, OptionType, PossibleValue, Token } from '#core';
export type Option = {
    name: string;
    type: OptionType;
    repeats: boolean;
    field?: string;
    values?: readonly PossibleValue[];
};
export type Read = {
    given: Record<string, unknown>;
    adx: Record<string, unknown>;
    listed: string | undefined;
    seen: Set<string>;
    issues: Issue[];
};
type Call = {
    command: string;
    listable: ReadonlySet<string>;
};
export declare function argumentsOf(tokens: readonly Token[], options: ReadonlyMap<string, Option>, call: Call): Read;
export declare const optionName: (field: string) => string;
export {};

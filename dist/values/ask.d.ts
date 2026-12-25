import type { AnyList, PossibleValue, Sourced } from '#core';
export type Asked = {
    kind: 'values';
    values: readonly PossibleValue[];
    afterHold: boolean;
} | {
    kind: 'requires';
    fields: readonly string[];
} | {
    kind: 'existing';
    names: readonly string[];
} | {
    kind: 'list';
    list: AnyList;
} | {
    kind: 'none';
};
export type Asker = (...question: Parameters<typeof asked>) => Promise<Asked | {
    kind: 'refused';
} | {
    kind: 'held';
}>;
export declare function asked(command: Sourced, field: string, input: Readonly<Record<string, unknown>>): Promise<Asked>;

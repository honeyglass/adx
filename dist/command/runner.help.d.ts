import type { OptionType } from '#core';
import type { FieldOf } from './runner.schema.ts';
export type AdxOption = {
    option: string;
    type: OptionType;
    description: string;
    valueName?: string;
};
export type Help = {
    command: string;
    description: string;
    fields: readonly (FieldOf & {
        global: boolean;
        lists: boolean;
    })[];
    options: readonly AdxOption[];
    example: unknown;
};
export declare function helpFacts(help: Help): {
    example?: {} | null | undefined;
    command: string;
    description: string;
    options: ({
        lists?: boolean | undefined;
        global?: boolean | undefined;
        repeats?: boolean | undefined;
        default?: {} | null | undefined;
        required?: boolean | undefined;
        description?: string | undefined;
        field: string;
        type: OptionType;
        option?: string | undefined;
    } | {
        option: string;
        type: OptionType;
        description: string;
    })[];
};
export declare function helpText(help: Help): string;

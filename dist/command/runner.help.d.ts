import type { OptionType } from '#core';
import type { Answered } from './answered.ts';
import type { FieldOf } from './runner.schema.ts';
/** `valueName` stands for the value in the help text only, in place of the type. */
export type AdxOption = {
    option: string;
    type: OptionType;
    description: string;
    valueName?: string;
};
export type Help = {
    /** The words of the call, the tool's name first. */
    command: string;
    description: string;
    fields: readonly FieldOf[];
    options: readonly AdxOption[];
    example: unknown;
};
export declare function helpOf(help: Help): Answered;
export declare function helpFacts(help: Help): {
    example?: {} | null | undefined;
    command: string;
    description: string;
    fields: {
        repeats?: boolean | undefined;
        default?: {} | null | undefined;
        required?: boolean | undefined;
        description?: string | undefined;
        type: OptionType;
        option?: string | undefined;
        field: string;
    }[];
    options: {
        option: string;
        type: OptionType;
        description: string;
    }[];
};

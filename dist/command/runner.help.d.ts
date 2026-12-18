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
    /** `global` for a field of the global input, `lists` for one whose option alone lists values. */
    fields: readonly (FieldOf & {
        global: boolean;
        lists: boolean;
    })[];
    options: readonly AdxOption[];
    example: unknown;
};
export declare function helpOf(help: Help): Answered;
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

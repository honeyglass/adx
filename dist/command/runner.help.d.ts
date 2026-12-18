/**
 * What --help shows: what a command takes, made from its declaration, as facts and as text.
 *
 * AdxOption, Help: an option adx gives a command, with what it does, and what help reads.
 * helpFacts: the facts, which `schema <command>` and --help as JSON show.
 * helpText: the text a person at a terminal reads.
 *
 * There is no help text to write: the words, `description`, the fields with their `.describe()`, the
 * options of adx and the example all come from the command.
 *
 * @example return helpText({ command: 'hello greet', description, fields, options, example });
 */
import type { OptionType } from '#core';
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

/**
 * The answer of --help: what a command takes, made from its declaration, as facts and as text.
 *
 * AdxOption, Help: an option adx gives a command, with what it does, and what help reads.
 * helpOf: the facts, and the text a person at a terminal reads.
 * helpFacts: the facts alone, which `schema <command>` shows too.
 *
 * There is no help text to write: the words, `description`, the fields with their `.describe()`, the
 * options of adx and the example all come from the command.
 *
 * @example return helpOf({ command: 'hello greet', description, fields, options, example });
 */
import type { OptionType } from '../core/index.ts';
import type { Answered } from './answered.ts';
import type { FieldOf } from './input.ts';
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

import type { Step } from '#core';
export type NextStep = {
    description: string;
    command?: string;
    requires?: string[];
};
/**
 * `tool` names the tool that answers; `input` is the input of the call as its caller gave it;
 * `global` names the global fields its command takes, as `schema` shows them; `directories` holds
 * each root the call moved, by its option, so a named command lands there too; `knowsSchema` says
 * whether the tool's `schema` shows a name.
 */
export type Context = {
    tool: string;
    input: Readonly<Record<string, unknown>>;
    global: readonly string[];
    directories: readonly {
        option: string;
        directory: string;
    }[];
    knowsSchema: (name: string) => boolean;
};
/**
 * The step written out for the call that answers it.
 *
 * A step to a command carries the fields it gives, the global fields that the call and the command
 * both take, and the fields it carries as far as the command would take the call's values
 * together. A field the call has as its own passed no check of the global field of that name, so
 * it reaches a global field of the command only as a carried one. The global fields stand first,
 * then the command's own in the order of its schema, then what only --input takes, then each
 * directory the call moved, since a variable set for one shell call does not reach the next; a
 * listed field comes after them, alone, with no value, so the call lists its values, and the
 * options of adx come last. `requires` names each required field the line leaves open, and each
 * the step names, but never a listed one.
 *
 * A step to `schema` names a schema or a command the tool's `schema` knows; a step made in a
 * function, such as in `next`, is checked here, where the answer writes it out.
 *
 * @param step - a step a command, a hint or the tool named
 * @param context - the call that answers it
 * @returns the step as the answer writes it; a step from step() has no command
 * @throws a bug refusal, DECLARATION, for a step to a command that no tool lists, to a name
 * `schema` does not know, or with a command by hand that is no plain call of the tool
 */
export declare function stepAnswer(step: Step, context: Context): Promise<NextStep>;

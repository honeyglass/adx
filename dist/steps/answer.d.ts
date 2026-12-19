import type { ResolvedStep, Step } from '#core';
/**
 * `tool` names the tool that answers; `place` the call the step stands in, such as `hello add`;
 * `input` is the input of the call as its caller gave it; `global` names the global fields its
 * command takes, as `schema` shows them; `directories` holds each root the call moved, by its
 * option, so a named command lands there too; `knowsSchema` says whether the tool's `schema`
 * shows a name.
 */
export type Context = {
    tool: string;
    place: string;
    input: Readonly<Record<string, unknown>>;
    global: readonly string[];
    directories: readonly {
        option: string;
        directory: string;
    }[];
    knowsSchema: (name: string) => boolean;
};
/**
 * The step resolved for the call that answers it.
 *
 * A step to a command carries the fields it gives, the global fields that the call and the command
 * both take, and the fields it carries as far as the command would take the call's values
 * together. A field the call has as its own passed no check of the global field of that name, so
 * it reaches a global field of the command only as a carried one. The global fields stand first,
 * then the command's own in the order of its schema. The step carries each directory the call
 * moved, and a listed field with no value, so the call lists its values, beside the options of adx
 * it gives. `requires` names each required field the step leaves open, and each the step names,
 * but never a listed one.
 *
 * A step to `schema` by a name an author gives names a schema or a command the tool's `schema`
 * knows; a step made in a function, such as in `next`, is checked here, where the call resolves
 * it. adx's own steps to `schema` name the command they belong to, or nothing, and need no check.
 *
 * @param step - a step a command, an issue, an after or the tool named
 * @param context - the call that answers it
 * @returns the step as the answer holds it; a step from step() names no command
 * @throws a bug refusal, DECLARATION, for a step to a command that no tool lists, to a name
 * `schema` does not know, or for a value no maker of a step made
 */
export declare function stepAnswer(step: Step, context: Context): Promise<ResolvedStep>;

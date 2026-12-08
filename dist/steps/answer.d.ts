import type { Step } from '../core/index.ts';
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
 * @param step - a step a command, a hint or the tool named
 * @param context - the call that answers it
 * @returns the step as the answer writes it; a step from step() has no command
 * @throws a bug refusal, DECLARATION, for a step to a command that no tool lists, to a name
 * `schema` does not know, or with a command by hand that is no plain call of the tool
 */
export declare function stepAnswer(step: Step, context: Context): Promise<NextStep>;

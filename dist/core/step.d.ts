/**
 * A next move: a step for the person, or a step to a command that the answer writes out later.
 *
 * Step, isStep: what every step has, what it does, and whether a maker of this file made a value.
 * step: a step for the person, such as an upload by hand: it has a description and no command.
 * CommandStep, commandStep: a step to a command, with the fields it gives, requires, carries and
 * lists.
 * Target, TargetField, OptionType: what a step reads of the command it names, and an option's type.
 * callText: how a message names a command, by its call or, while no tool lists it, by what it does.
 * StepOption, StepParts, partsOfStep: an option of adx a step gives, and what a step to a
 * command holds.
 * schemaStep, schemaNameOf: a step to adx's own command `schema`, and the name it shows.
 * callStep, wordsOfStep: a step to a call of adx's own, such as `hello --version`, and its words.
 * staticStepAnswer: a static step, whose line needs no call, written as the answer writes it.
 * unmadeStepIssue: the DECLARATION issue of a value no maker of a step made.
 *
 * Only the makers of this file make a step, so the command a step names exists and its options
 * fit its fields. A step is made before its command line can be known: the tool that lists the
 * command, the global fields of the call and the fields a refusal carries come from the call that
 * answers it. So a step keeps what it was made of in a table beside it, and the answer writes the
 * line. The step then has only the members an author reads, as an Issue has. A step to `schema`
 * keeps its name in the table the same way, since only the call knows the tool. A static step, one
 * for the person or one to a call of adx's own, needs no call: the answer writes it as it stands.
 * A value the table does not know is a value no maker of a step made, such as a step written by
 * hand in a tool without types.
 *
 * @example const step = commandStep(runner, { lang: 'de' }).requires('style');
 */
import type { NextStep } from './answer.ts';
declare const made: unique symbol;
/** A next move. Only command.step(), schema.step() and step() make one. */
export interface Step {
    readonly description: string;
    /** On the type only, so a step written by hand does not compile; no value has it. */
    readonly [made]: true;
}
/**
 * `Lists` names the fields the step can list: those with a source in the `values` of the command.
 * `Requires` names the fields `requires` takes. A field is listed or required, never both.
 */
export interface CommandStep<Fields, Lists extends string = never, Requires extends string = keyof Fields & string> extends Step {
    requires<Field extends Requires = never>(...fields: Field[]): CommandStep<Fields, Exclude<Lists, Field>, Requires>;
    carry(...fields: (keyof Fields & string)[]): CommandStep<Fields, Lists, Requires>;
    lists<Field extends Lists>(field: Field): CommandStep<Fields, Lists, Exclude<Requires, Field>>;
}
/** The type of an option: no value, a string, a number read from its text, or --input only. */
export type OptionType = 'boolean' | 'string' | 'number' | 'json';
/**
 * One field of the command a step names. `option` is absent for a field of --input only;
 * `global` marks a field of the tool's global input.
 */
export type TargetField = {
    field: string;
    option?: string;
    type: OptionType;
    repeats: boolean;
    required: boolean;
    global: boolean;
};
export interface Target {
    readonly description: string;
    /** The name of the tool and the words of the command, or undefined while no tool lists it. */
    readonly call: readonly string[] | undefined;
    fields(): readonly TargetField[];
    /**
     * The carried values a real call of the command would take together, as one call, beside the
     * fields that call would hold and the field it lists.
     */
    accepts(carried: Readonly<Record<string, unknown>>, beside: Readonly<Record<string, unknown>>, listed: string | undefined): Promise<Record<string, unknown>>;
}
/**
 * @param target - a command
 * @returns how a message names the command: its call, such as `hello greet`, or what it does while
 * no tool lists it, such as `the command that greets one person`
 */
export declare const callText: (target: Target) => string;
/** An option of adx, without its dashes, such as `replace`, or `cursor` with its value. */
export type StepOption = {
    option: string;
    value?: string;
};
/**
 * `given` holds the values the step gives; `fromCall` the values a step adx derives takes from the
 * call, which the answer lets into a global field only when the call takes it too; `options` are
 * options of adx the call gives, such as `replace`, written after the fields.
 */
export type StepParts = {
    description: string;
    target: Target;
    given: Readonly<Record<string, unknown>>;
    fromCall: Readonly<Record<string, unknown>>;
    required: readonly string[];
    carried: readonly string[];
    listed: string | undefined;
    options: readonly StepOption[];
};
/**
 * @param target - the command the step names
 * @param given - the fields the step gives, as a caller writes them
 * @param parts - the options of adx the step gives, such as replace; what it does, when it is
 * not what the command does, as a following page; and the values it takes from the call
 * @returns the step, which requires, carries and lists nothing yet
 */
export declare function commandStep<Fields, Lists extends string>(target: Target, given: Readonly<Record<string, unknown>>, parts?: Partial<Pick<StepParts, 'options' | 'description' | 'fromCall'>>): CommandStep<Fields, Lists>;
/** @returns whether a maker of this file made the value */
export declare const isStep: (value: unknown) => value is Step;
/** @returns the parts of a step to a command, or undefined for any other step */
export declare const partsOfStep: (step: Step) => StepParts | undefined;
/** A step for the person: it has a description and no command. */
export declare const step: (description: string) => Step;
/**
 * @param description - what the step does
 * @param name - a schema or a command by its words, '' for every command
 * @returns the step to `schema` with that name
 */
export declare const schemaStep: (description: string, name: string) => Step;
/**
 * @returns the name a step to `schema` shows, '' for every command, undefined for any other step
 */
export declare const schemaNameOf: (step: Step) => string | undefined;
/**
 * A step to a call of adx's own, by its words, the program first: `['hello', 'schema', 'greet']`.
 */
export declare const callStep: (description: string, words: readonly string[]) => Step;
/** @returns the words of a step callStep made, or undefined for any other step */
export declare const wordsOfStep: (step: Step) => readonly string[] | undefined;
/**
 * @param owner - what the step belongs to, such as a call, an issue or an after
 * @returns the DECLARATION issue of a value no maker of a step made
 */
export declare const unmadeStepIssue: (owner: string) => import("./issue.ts").Issue<never>;
/**
 * The line of a call of adx's own is written from its words, so each value stands as one word.
 *
 * @param step - a static step: one for the person, or one to a call of adx's own
 * @param owner - what the step belongs to, as the message of a value no maker of a step made names
 * it
 * @returns the step as the answer writes it
 * @throws a bug refusal, DECLARATION, for a step to a command or to `schema`, whose line only a
 * call of the tool writes, and for a value no maker of a step made
 */
export declare function staticStepAnswer(step: Step, owner: string): NextStep;
export {};

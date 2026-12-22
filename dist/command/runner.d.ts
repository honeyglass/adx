import type { Act, Answer, Declared, Issue, ResolvedStep, RootOption, Samples, Schema, Sourced, Sources, Stdin, Step, TargetField, Token, Writer } from '#core';
import type { Answered } from './answered.ts';
import type { Obj, Shared, Spec } from './types.ts';
export type Kind = 'read' | 'list' | 'effect';
/**
 * `fields` holds the names --fields gave, if any; `lists` the field whose option came alone;
 * `cursor` the cursor --cursor gave; `replace` whether the call said --replace; `directories` the
 * directory each root option gave, by the name of its root.
 */
export type Run = {
    dryRun: boolean;
    fields: readonly string[] | undefined;
    lists: string | undefined;
    cursor: string | undefined;
    replace: boolean;
    directories: Readonly<Record<string, string>>;
};
/** The input of a call as its options and --input gave it, and what the run is asked for. */
export type Ready = {
    input: unknown;
    run: Run;
};
/**
 * The tool answers an invoke of its command as a call of the tool: its setup checked first, then
 * the fields of adx read from the input, with the steps after it, and with the steps of each after
 * for the codes of its issues, each step written by `write`. It rejects with a refusal of the
 * samples, such as a seed that names no root, and invoke answers it.
 */
export type Through = <Next>(call: {
    runner: Runner;
    input: unknown;
    samples: Samples;
    write: (step: ResolvedStep) => Next | undefined;
}) => Promise<{
    answer: Answer<unknown, Next>;
    err: string;
}>;
/**
 * `tool` is the name of the tool, `words` the words of the command in its table, `sources` the
 * port through which the command asks the sources of its fields, `roots` the tool's roots, and
 * `act` the send its `apply` gets.
 */
export type Place = {
    tool: string;
    words: string;
    through: Through;
    sources: Sources;
    roots: readonly RootOption[];
    act: Act;
};
/** The options adx gives some command, and the commands each goes to, as `schema` lists them. */
export declare const SHARED_OPTIONS: {
    option: string;
    type: import("#core").OptionType;
    description: string;
    for: string;
}[];
/** Every option adx gives some command, so no root option may take its name. */
export declare const ADX_OPTIONS: string[];
export declare class Runner implements Sourced {
    #private;
    readonly kind: Kind;
    readonly spec: Spec;
    readonly input: Obj;
    /** Every place a tool lists the command; more than one is a DECLARATION error. */
    readonly places: Place[];
    constructor(kind: Kind, spec: Spec, global: Shared | undefined);
    get name(): string;
    get description(): string;
    /** The top fields of the input, the global ones among them: the places a file may stand at. */
    fieldNames(): string[];
    get call(): readonly [string, ...string[]] | undefined;
    /** @returns each field of the input with its option, the global fields marked */
    fields(): TargetField[];
    /**
     * The command's own `values` win, then those of the global input for a global field it takes;
     * an enum is a source of its own values.
     *
     * @returns the source of the field, or undefined for a field without one
     */
    sourceOf(field: string): Declared | undefined;
    /**
     * A source in `values` may list fewer values than the enum of its field, and an issue names none
     * of the values that source leaves out.
     *
     * @returns the values of an enum field, or undefined for another and for one with such a source
     */
    enumValuesOf(field: string): {
        value: string;
        description?: string | undefined;
    }[] | undefined;
    /**
     * The one place that decides the values a step carries: each passes the schema of its field,
     * and the sources take them together, as one call. A command no tool lists has no sources to
     * ask, so every value stays out.
     *
     * @param carried - the values of the call for the fields the step carries
     * @param beside - the other fields a real call of the step would hold
     * @param listed - the field the step lists, whose source gets the values too
     * @returns the carried values a real call of the command would take
     */
    accepts(carried: Readonly<Record<string, unknown>>, beside: Readonly<Record<string, unknown>>, listed: string | undefined): Promise<Record<string, unknown>>;
    /**
     * A step carries a path as adx shows it, cleaned and relative to its root, so
     * `./internal/billing/` rides along as `internal/billing`; a field that fails its schema stays
     * as given.
     *
     * @param given - the input of the call as its caller gave it
     * @returns the same input, each path field, or list of paths, as adx shows it
     */
    shown(given: Readonly<Record<string, unknown>>): Record<string, unknown>;
    /**
     * @param tokens - the tokens of the call after the command words
     * @param before - the issues of the tokens before the command words
     * @param stdin - what the call reads from stdin, read only for `--input -` and never for --help
     * @returns the answer when the call ends before its handler, `help` for --help in a call without
     * a mistake, which the tool answers, else the call ready for it
     */
    read(tokens: readonly Token[], before: readonly Issue[], stdin: Stdin): Promise<Answered | Ready | {
        help: true;
    }>;
    /**
     * A field of adx is one the command takes as an option: any other stays in the input, where
     * the command's schema refuses it, and the command's own field of that name reaches its
     * handler. Without a command line nothing is given alone, so the call lists no values.
     *
     * @param given - the input of the call, with the options of adx as fields
     * @returns the refusal of a wrong field of adx, else the call ready for its handler
     */
    ready(given: unknown): Answered | Ready;
    /**
     * invoke answers as the tool that lists the command, and as the command alone before one does;
     * both read the fields of adx from the input, and write each step with the writer of invoke.
     *
     * @param input - the input of the call, with the options of adx as fields
     * @param samples - the variables, the seed and the mocks of the test that invokes the command
     * @param write - the writer of the way: one resolved step in its form, or undefined to leave it
     * out
     * @returns the answer, and what stderr gets
     * @throws a refusal of the samples, such as a seed that names no root, as the tool that lists
     * the command; a refusal and a bug, for the command alone; invoke answers each
     */
    through<Next>(input: unknown, samples: Samples, write: (step: ResolvedStep) => Next | undefined): Promise<{
        answer: Answer<unknown, Next>;
        err: string;
    }>;
    /**
     * The answer of the handler, once the schema, the paths and the lists passed.
     *
     * A list answers its outline, the key first, or the fields --fields names, of each item of its
     * page (rule 16). What `next`, `after` and the text of a list read is the whole page.
     *
     * The sources come from the tool that lists the command, so a command no tool lists checks no
     * value against a list. An INVALID_INPUT issue with a schema place gets its command from the
     * tool, which knows the schemas it may lie in.
     *
     * @param value - the input of the call, from its options and --input, or from invoke
     * @param run - whether it is a dry run, the fields the answer keeps, and a field to list
     * @param writer - the writes of the call, which a tool gives; none for a command no tool lists
     * @returns the answer, or the values of the field to list; a refusal of the schema, of a path,
     * of a list or of the handler, and a bug, are thrown
     */
    answered(value: unknown, run: Run, writer: Writer | undefined): Promise<Answered>;
    /**
     * An issue can stand at a root by its name, so a field of that name would make its path say
     * two things; a root from envDir also takes an option of its name.
     *
     * @returns one DECLARATION issue per field named like an option adx gives the command or like
     * a root, per option two fields would share, and per field the global input would replace
     */
    clashes(): Issue[];
    /**
     * The compiler checks the type of an example, not its values, such as a `.regex()`.
     *
     * Only the input schema is checked here. A path that leaves its root and a value outside a
     * source of `values` show only at a call, since they need the disk or the sources.
     *
     * @returns one DECLARATION issue per place where the example `schema` shows fails the input,
     * or one for an input that throws on the example, such as in a transform
     */
    exampleIssues(): Issue[];
    /**
     * @returns what `schema <command>` and --help as JSON show beside the input and the answer: the
     * command with its description, its options and its example, the listing of a list, and
     * `replace` of an effect whose every write replaces
     */
    schemaFacts(): {
        replace?: string | undefined;
        listing?: {
            key: string | undefined;
            fields: string[];
            pageSize: number;
        } | undefined;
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
            type: import("#core").OptionType;
            option?: string | undefined;
        } | {
            option: string;
            type: import("#core").OptionType;
            description: string;
        })[];
    };
    /** @returns the text of --help, which a person at a terminal reads */
    helpText(): string;
    /**
     * The answer of the command, not the answers of an option given alone or of --help.
     *
     * @param step - the schema of one step as the way that shows the answer writes it
     * @returns the schema of that answer, with the result whole or as --fields may cut it
     */
    answer(step: Schema): Schema;
    /** @returns the fields of an item that the outline of a list leaves out */
    hidden(): string[];
    /** The size of every page of a list: its own, or 50. */
    pageSize(): number;
    /** @returns the step to what the command takes, or undefined while no tool lists it */
    schemaStep(): Step | undefined;
}

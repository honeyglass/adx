import type { Act, Answer, Declared, Issue, ResolvedStep, RootOption, Samples, Schema, Sourced, Sources, Stdin, Step, TargetField, Token, Writer } from '#core';
import type { Answered } from './answered.ts';
import type { Obj, Shared, Spec } from './types.ts';
export type Kind = 'read' | 'list' | 'effect';
export type Run = {
    dryRun: boolean;
    fields: readonly string[] | undefined;
    lists: string | undefined;
    cursor: string | undefined;
    replace: boolean;
    directories: Readonly<Record<string, string>>;
};
export type Ready = {
    input: unknown;
    run: Run;
};
export type Through = <Next>(call: {
    runner: Runner;
    input: unknown;
    samples: Samples;
    write: (step: ResolvedStep) => Next | undefined;
}) => Promise<{
    answer: Answer<unknown, Next>;
    err: string;
}>;
export type Place = {
    tool: string;
    words: string;
    through: Through;
    sources: Sources;
    roots: readonly RootOption[];
    act: Act;
};
export declare const SHARED_OPTIONS: {
    option: string;
    type: import("#core").OptionType;
    description: string;
    for: string;
}[];
export declare const ADX_OPTIONS: string[];
export declare class Runner implements Sourced {
    #private;
    readonly kind: Kind;
    readonly spec: Spec;
    readonly places: Place[];
    constructor(kind: Kind, spec: Spec, global: Shared | undefined);
    get input(): Obj;
    get name(): string;
    get description(): string;
    fieldNames(): string[];
    get call(): readonly [string, ...string[]] | undefined;
    fields(): TargetField[];
    sourceOf(field: string): Declared | undefined;
    enumValuesOf(field: string): {
        value: string;
        description?: string | undefined;
    }[] | undefined;
    accepts(carried: Readonly<Record<string, unknown>>, beside: Readonly<Record<string, unknown>>, listed: string | undefined): Promise<Record<string, unknown>>;
    shown(given: Readonly<Record<string, unknown>>): Record<string, unknown>;
    read(tokens: readonly Token[], before: readonly Issue[], stdin: Stdin): Promise<Answered | Ready | {
        help: true;
    }>;
    ready(given: unknown): Answered | Ready;
    through<Next>(input: unknown, samples: Samples, write: (step: ResolvedStep) => Next | undefined): Promise<{
        answer: Answer<unknown, Next>;
        err: string;
    }>;
    answered(value: unknown, run: Run, writer: Writer | undefined): Promise<Answered>;
    clashes(): Issue[];
    otherVersionIssues(about: string): Issue[];
    outputs(): [property: string, schema: Schema][];
    exampleIssues(): Issue[];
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
    helpText(): string;
    answer(step: Schema): Schema;
    hidden(): string[];
    pageSize(): number;
    schemaStep(): Step | undefined;
}

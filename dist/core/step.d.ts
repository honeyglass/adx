import type { AdxFields } from './command.ts';
declare const made: unique symbol;
export interface Step {
    readonly description: string;
    readonly [made]: true;
}
export interface CommandStep<Fields, Lists extends string = never, Requires extends string = keyof Fields & string> extends Step {
    requires<Field extends Requires = never>(...fields: Field[]): CommandStep<Fields, Exclude<Lists, Field>, Requires>;
    carry(...fields: (keyof Fields & string)[]): CommandStep<Fields, Lists, Requires>;
    lists<Field extends Lists>(field: Field): CommandStep<Fields, Lists, Exclude<Requires, Field>>;
}
export type OptionType = 'boolean' | 'string' | 'number' | 'json';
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
    readonly call: readonly string[] | undefined;
    fields(): readonly TargetField[];
    accepts(carried: Readonly<Record<string, unknown>>, beside: Readonly<Record<string, unknown>>, listed: string | undefined): Promise<Record<string, unknown>>;
}
export declare const callText: (target: Target) => string;
export type StepParts = {
    description: string;
    target: Target;
    given: Readonly<Record<string, unknown>>;
    fromCall: Readonly<Record<string, unknown>>;
    required: readonly string[];
    carried: readonly string[];
    listed: string | undefined;
    options: Readonly<Partial<AdxFields>>;
};
export declare function commandStep<Fields, Lists extends string>(target: Target, given: Readonly<Record<string, unknown>>, parts?: Partial<Pick<StepParts, 'options' | 'description' | 'fromCall'>>): CommandStep<Fields, Lists>;
export declare const isStep: (value: unknown) => value is Step;
export declare const partsOfStep: (step: Step) => StepParts | undefined;
export declare const step: (description: string) => Step;
export declare const schemaStep: (description: string, name: string) => Step;
export declare const knownSchemaStep: (description: string, name: string) => Step;
export declare const schemaNameOf: (step: Step) => string | undefined;
export declare const callStep: (description: string, words: readonly string[]) => Step;
export declare const wordsOfStep: (step: Step) => readonly string[] | undefined;
export declare const fieldsStep: (description: string, call: readonly string[], listed: TargetField) => Step;
export declare const unmadeStepIssue: (owner: string) => import("./issue.ts").Issue<never>;
export type ResolvedStep = {
    readonly kind: 'person';
    readonly description: string;
} | {
    readonly kind: 'call';
    readonly description: string;
    readonly words: readonly string[];
} | {
    readonly kind: 'schema';
    readonly description: string;
    readonly name: string;
} | {
    readonly kind: 'command';
    readonly description: string;
    readonly call: readonly string[];
    readonly given: readonly {
        readonly field: TargetField;
        readonly value: unknown;
    }[];
    readonly directories: readonly {
        readonly option: string;
        readonly directory: string;
    }[];
    readonly listed?: TargetField;
    readonly options: Readonly<Partial<AdxFields>>;
    readonly requires: readonly string[];
};
export declare function staticStepAnswer(step: Step, owner: string): ResolvedStep;
export declare function personStep(step: ResolvedStep): {
    description: string;
};
export {};

export declare const PAGE_SIZE = 50;
export declare const GAP = 2;
export declare const OUTPUT_OPTION = "output";
export declare const OUTPUT_FORMS: readonly [{
    readonly value: "text";
    readonly description: "text for a person";
}, {
    readonly value: "json";
    readonly description: "one JSON document for a program";
}];
export declare const FROM_STDIN = "-";
export declare const PROTO = "__proto__";
export declare const MISSING_SCHEMAS: {
    readonly output: "has no output, the schema of its answer";
    readonly item: "has no item, the schema of each item";
    readonly 'plan.output': "has no plan.output, the schema of what plan answers";
    readonly 'apply.output': "has apply and no apply.output, the schema of what apply adds";
};
export declare const RUN_OPTIONS: string[];
export declare const ONE_WORD: RegExp;

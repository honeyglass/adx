import { Facts } from './answer.schema.ts';
import type { Answer } from './answer.schema.ts';
import type { Asked, Called, Caller } from './caller.ts';
export type Command = {
    words: string[];
    facts: Facts;
    example: Record<string, unknown> | undefined;
};
export type Known = {
    name: string;
    commands: Command[];
    schemas: string[];
    remotes: string[];
    codes: string[];
    skill: string | undefined;
    groups: string[][];
    started: string[];
    schema: string[];
    unexampled: string[];
};
export declare class Probing {
    #private;
    readonly calls: Called[];
    readonly namedCalls: Called[];
    readonly named: string[];
    constructor(caller: Caller);
    known(): Promise<Known>;
    ask(asked: Asked): Promise<Called>;
    alone(asked: Asked): Promise<Called>;
    unreached(called: Called): string | undefined;
    get unmocked(): readonly string[];
    get closed(): string[];
    raised(): Set<string>;
    get watched(): string;
    line(called: Asked): string;
    wordsOf(called: Asked): string[];
}
export declare const firstOf: (answer: Answer | undefined) => string;

import type { ResolvedStep } from '#core';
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
export declare function stepAnswer(step: unknown, context: Context): Promise<ResolvedStep>;

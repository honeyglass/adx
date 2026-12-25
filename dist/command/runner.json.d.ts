import type { Issue, Stdin } from '#core';
export declare function jsonInput(given: Record<string, unknown>, value: string, stdin: Stdin | undefined): Promise<{
    input: {};
    issues: Issue<string>[];
}>;

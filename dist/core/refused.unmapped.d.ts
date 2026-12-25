import type { Issue } from './issue.ts';
export declare function issueOf(error: unknown, about?: string, after?: string): Issue<never>;
export type PathError = {
    syscall: string;
    path: string;
    code: string;
};
export declare const pathErrorOf: (error: unknown) => PathError | undefined;

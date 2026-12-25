import type { Tool } from '#tool';
import type { Samples } from './run.ts';
export type Asked = {
    argv: readonly string[];
    stdin?: string;
    command?: string;
};
export type Called = Asked & {
    exitCode: number | null;
    stdout: string;
    stderr: string;
    changed: string[];
    sent: string[];
    ran: string[];
};
export interface Session {
    call(asked: Asked): Promise<Called>;
}
export interface Context {
    test(name: string, run: (t: Context) => Promise<void>): Promise<unknown>;
    after(run: () => void): void;
    todo(message: string): void;
}
export type Cleanup = Pick<Context, 'after'>;
export interface Caller {
    readonly mocked: readonly string[];
    readonly mockedPrograms: readonly string[];
    readonly closedBy: string;
    session<Returned>(work: (session: Session) => Promise<Returned>): Promise<Returned>;
    readonly watched: string;
}
export declare function toolCaller(tool: Tool, samples: Samples): Promise<Caller>;
export type Heard = {
    sent: string[];
    ran: string[];
};
export declare const changedIn: (before: ReadonlyMap<string, string>, after: ReadonlyMap<string, string>) => string[];
export declare const mockedBy: (samples: Samples) => string[];
export declare const mockedPrograms: (samples: Samples) => string[];

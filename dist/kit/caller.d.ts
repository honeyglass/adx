import type { Tool } from '#tool';
import type { Samples } from './run.ts';
/** `command` names the command the probe calls, by its words, for the checks of its kind. */
export type Asked = {
    argv: readonly string[];
    stdin?: string;
    command?: string;
};
export type Called = Asked & {
    exitCode: number | null;
    stdout: string;
    stderr: string;
    /** Each path of the scratch directory the call made, changed or removed. */
    changed: string[];
    /** Each request a mock answered, such as `POST /tickets`. */
    sent: string[];
    /** Each run a mock of a program answered, as one command line. */
    ran: string[];
};
export interface Session {
    call(asked: Asked): Promise<Called>;
}
/**
 * What conformance uses of the TestContext of node:test: a subtest per probe, a cleanup when the
 * test ends, and a todo for a probe that cannot run yet.
 */
export interface Context {
    test(name: string, run: (t: Context) => Promise<void>): Promise<unknown>;
    after(run: () => void): void;
    todo(message: string): void;
}
/** What closes the servers of the mocks when the check ends. */
export type Cleanup = Pick<Context, 'after'>;
export interface Caller {
    /** The name of each remote a mock stands for, so a request to another one is not probed. */
    readonly mocked: readonly string[];
    /** The name of each program a mock stands for, so a run of another one is not probed. */
    readonly mockedPrograms: readonly string[];
    /** The token in ADX_MOCKS_ONLY, which ends a refusal of the closed network and no other. */
    readonly closedBy: string;
    /** Runs the work in a fresh scratch directory with the seed copied in. */
    session<Returned>(work: (session: Session) => Promise<Returned>): Promise<Returned>;
    /** Which directories a call's `changed` covers, for a finding about what it changed. */
    readonly watched: string;
}
/**
 * The caller of a tool that tool() made, whose sessions note what each call left.
 *
 * A session notes what each call changed in its scratch directory and at the top of the test's
 * working directory but `.git`, where a handler that writes around adx lands, which requests
 * reached the mocks of remotes, and which runs the mocks of programs answered. What a handler
 * writes with console stands before the answer, as in the program.
 *
 * @param tool - the value tool() returned
 * @param samples - the variables, the seed and the mocks of every call
 * @throws a fix RefusalError for a tool that tool() did not make
 */
export declare function toolCaller(tool: Tool, samples: Samples): Promise<Caller>;
/** What the mocks heard while a call ran: the requests of remotes, and the runs of programs. */
export type Heard = {
    sent: string[];
    ran: string[];
};
/** @returns the path of each entry that is new, gone or different */
export declare const changedIn: (before: ReadonlyMap<string, string>, after: ReadonlyMap<string, string>) => string[];
/** @returns the name of each remote the samples give a mock for */
export declare const mockedBy: (samples: Samples) => string[];
/** @returns the name of each program the samples give a mock for */
export declare const mockedPrograms: (samples: Samples) => string[];

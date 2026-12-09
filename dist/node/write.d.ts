import type { Ran } from '#core';
export declare class Output {
    #private;
    constructor();
    /**
     * The answer of the call on stdout and stderr, and its exit code.
     *
     * An answer sets process.exitCode and does not exit, so Node writes all of a piped answer before
     * it ends. A reader that left, such as `| true` or `| head -1`, closes the pipe: the write then
     * fails with EPIPE, and the call ends quietly with the exit code of its answer.
     *
     * @param ran - the answer of the call, dropped once a bug ended the program
     */
    answer(ran: Ran): void;
    /**
     * The bug of an error no call awaited, which ends the program.
     *
     * A listener on the process keeps Node from ending on such an error, and an open timer would
     * keep the program alive, so the first one ends it with exit 2 once both streams are written,
     * and every later one writes nothing.
     *
     * @param ran - the answer of an error no call awaited; the program ends with exit 2
     */
    bug(ran: Ran): void;
    /** Ends the program at once with exit 2, for a bug that broke while it was answered. */
    stop(): void;
}
export declare const output: () => Output;

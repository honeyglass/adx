/**
 * The constants of node/.
 *
 * PROGRAM_MS: how long one call of a tool as a program may run in the test kit.
 * BODY_BYTES: how much of the body of a request a mock's server reads.
 * PIPES_MS: how long a started process is waited for after its end or its time, for its output.
 *
 * @example spawn(file, args, { timeout: PROGRAM_MS });
 */
/** Ten seconds, far beyond the tenth of a second one call takes, so only a hang reaches it. */
export declare const PROGRAM_MS = 10000;
/** A mebibyte, far beyond the arguments of any run a tool posts to the kit. */
export declare const BODY_BYTES = 1048576;
/**
 * A tenth of a second: what a process wrote before it ended lies in its pipes and is read at
 * once, so only a child that left its group and holds the output open reaches this.
 */
export declare const PIPES_MS = 100;

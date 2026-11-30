/**
 * The constants of node/.
 *
 * PROGRAM_MS: how long one call of a tool as a program may run in the test kit.
 * BODY_BYTES: how much of the body of a request a fake's server reads.
 *
 * @example spawn(file, args, { timeout: PROGRAM_MS });
 */
/** Ten seconds, far beyond the tenth of a second one call takes, so only a hang reaches it. */
export declare const PROGRAM_MS = 10000;
/** A mebibyte, far beyond the arguments of any run a tool posts to the kit. */
export declare const BODY_BYTES = 1048576;

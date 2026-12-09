import type { Issue } from '#core';
import type { Caller, Cleanup } from './caller.ts';
import type { Samples } from './run.ts';
/**
 * The caller of a command line, each session in a fresh scratch directory of its own.
 *
 * A root whose name or variable has not its form is refused before a directory is made. The seed
 * of each root is copied into its directory, that of a root without a variable into the working
 * directory, which it follows; a root without a seed starts empty, and a seed of a root the tool
 * does not have is refused before a probe. The roots come from `tool schema`, which the caller
 * reads once in a bare session.
 *
 * Each mock answers on a local port, and the variable of its remote's URL points the program
 * there. The mock of a program reaches the tool with no variable of its own: the first origin of
 * ADX_MOCK_ORIGINS is the kit's own, a server that answers the kit's route for the mocks of
 * programs and nothing else, so that route never shares a server with the routes of a remote's
 * mock.
 *
 * @param t - what closes the servers of the mocks when the check ends
 * @param words - the command line that starts the tool
 * @param samples - the variables, the seed and the mocks of every call
 * @throws a refusal URL_NOT_ALLOWED for a mock whose remote has a fixed URL or is public,
 * INVALID_INPUT at `env` for a variable of the samples the kit sets itself, and INVALID_INPUT at
 * `seed` for a seed of a root the program does not have
 */
export declare function programCaller(t: Cleanup, words: readonly string[], samples: Samples): Promise<Caller>;
/**
 * @param env - the variables of the samples
 * @param more - the variables the kit sets for this tool, such as those of its roots
 * @returns one INVALID_INPUT issue at `env` per variable the kit sets itself
 */
export declare function kitVariableIssues(env: Readonly<Record<string, string>>, more?: readonly string[]): Issue<string>[];

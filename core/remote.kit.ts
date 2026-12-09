/**
 * What the test kit and a tool it runs as a program agree on: the variables the kit sets, and
 * the route it answers for the mock of a program.
 *
 * MOCKS_ONLY, MOCK_ORIGINS: the variables the test kit sets in a program it runs: the token that
 * closes its network and its programs, and the origins of the mocks the kit serves, the only
 * ones it may reach.
 * KIT_ORIGIN, kitOrigins: the form of an origin the kit serves, and the origins of a call that
 * have it.
 * PROGRAM_ROUTE: the kit's own route, on the origin of its own that it names first, where a
 * tool reads the mock of a program by the name of the program.
 * noProgramLead: how the refusal of a program the kit keeps closed begins.
 *
 * They stand in core/, since remote/ closes the network by them and program/ the programs.
 *
 * @example const [origin] = kitOrigins(around.env);
 */

/**
 * Set by the test kit only, to a token no program can guess. Any value closes the network and the
 * programs of a tool, and the refusal of a closed request or run ends with the token, so the kit
 * knows it its own.
 */
export const MOCKS_ONLY = 'ADX_MOCKS_ONLY';

/** The origins of the mocks the kit serves, joined by commas; a closed program reaches only them. */
export const MOCK_ORIGINS = 'ADX_MOCK_ORIGINS';

/**
 * Plain http to 127.0.0.1 at a port, as node/serve.ts serves each mock: an allow-list by form, so
 * an origin a program names in ADX_MOCK_ORIGINS off the machine is none.
 */
export const KIT_ORIGIN = /^http:\/\/127\.0\.0\.1:\d{1,5}$/;

/** @returns each origin the variable names that has the form the kit serves at, in its order */
export const kitOrigins = (env: Readonly<Record<string, string | undefined>>) =>
  (env[MOCK_ORIGINS] ?? '').split(',').filter(served => KIT_ORIGIN.test(served));

/**
 * The path the kit's own origin answers, and no server of a remote's mock, followed by the name
 * of the program, which has the form of a key, so it is one part of a path.
 */
export const PROGRAM_ROUTE = '/adx-kit/program/';

/** @returns the start of the message of a run of a program that no mock stands for */
export const noProgramLead = (name: string) => `the program ${name} has no mock in this test`;

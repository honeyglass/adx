/**
 * Remotes: the servers a tool talks to, the requests of `apply`, and the mocks of a test.
 *
 * remote, envUrl, bearer: a server, its address from a variable, and its token from one.
 * act: the send of `apply`, which the tool hands every command.
 * Line: the remotes of one call, which the tool runs each call on.
 * nameOf, variablesOf, setupIssuesOf: the name and the variables of a remote, which `schema`
 * names, and what of it the start checks.
 * mock, routed, reply, Json, Reply: a mock server of a test, the same for a remote of either
 * form, and an answer with a status.
 * heard, mockAnswer, urlVariableOf: a mock the test kit hears, what a mock answers, and the
 * variable that points a program at it.
 * ANSWER_BYTES, TIMEOUT_MS, REDIRECTS, RETRIES, PAUSE_MS: the largest answer of a server, how long
 * one try of a request may take, the redirects a public remote follows, and how often and after
 * which pause a read is tried again, for `schema`.
 *
 * @example const api = remote('ship', { label: 'the ship', url: envUrl('SHIP_URL', fallback), auth });
 */
export { bearer, envUrl, nameOf, setupIssuesOf, urlVariableOf, variablesOf } from './address.ts';
export { act } from './exchange.ts';
export { heard, mock, mockAnswer, reply, routed } from './fake.ts';
export type { Json, Reply } from './fake.ts';
export { ANSWER_BYTES, PAUSE_MS, REDIRECTS, RETRIES, TIMEOUT_MS } from './limits.ts';
export { Line } from './line.ts';
export { remote } from './remote.ts';

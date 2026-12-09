/**
 * Remotes: the servers a tool talks to, the requests of `apply`, and the mocks of a test.
 *
 * remote, envUrl, bearer: a server, its URL from a variable, and its token from one.
 * act: the send of `apply`, which the tool hands every command.
 * Line: the remotes of one call, which the tool runs each call on.
 * nameOf, variablesOf, setupIssuesOf: the name and the variables of a remote, which `schema`
 * names, and what of it the start checks.
 * serverOf: what a remote is, as adx reads it from what the tool gave, such as whether it is
 * public.
 * status: the HTTP status of a failed send.
 * mock, routed, reply, Json, Reply: a mock server of a test, the same for a remote of either
 * form, and a response with a status.
 * heard, mockResponse, urlVariableOf: a mock the test kit hears, what a mock responds, and the
 * variable that points a program at it.
 * RESPONSE_BYTES, TIMEOUT_MS, REDIRECTS, RETRIES, PAUSE_MS: the largest response of a server,
 * how long one try of a request may take, the redirects a public remote follows, and how often
 * and after which pause a read is tried again, for `schema`.
 * envMissing: the code of a variable the tool reads that is not set, which `schema` lists.
 *
 * @example const api = remote('ship', { label: 'the ship', url: envUrl('SHIP_URL', fallback), auth });
 */
export {
  bearer,
  envUrl,
  nameOf,
  serverOf,
  setupIssuesOf,
  urlVariableOf,
  variablesOf,
} from './address.ts';
export { act } from './exchange.ts';
export { heard, mock, mockResponse, reply, routed } from './mock.ts';
export type { Json, Reply } from './mock.ts';
export { PAUSE_MS, REDIRECTS, RESPONSE_BYTES, RETRIES, TIMEOUT_MS } from './limits.ts';
export { envMissing } from './issues.ts';
export { Line } from './line.ts';
export { remote } from './remote.ts';
export { status } from './status.ts';

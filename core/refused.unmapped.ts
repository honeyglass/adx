/**
 * The issue adx gives an error that nobody mapped, as the guide's "Errors you did not map" says.
 *
 * issueOf: the issue of the first error along the chain that adx knows, else INTERNAL_ERROR.
 * PathError, pathErrorOf: a system error on a path, and the first one along the chain.
 *
 * Each error is known by its properties, not by its class: an HTTP response by its status and
 * headers, a system error on a path by its syscall, path and code, a network error by its code.
 *
 * @example const issue = issueOf(new TypeError('fetch failed', { cause }));
 */
import { firstIn, isHttpResponse } from './refused.cause.ts';
import {
  accessRefused,
  internalError,
  networkFailed,
  serverBusy,
  serverRefused,
  systemRefused,
} from './codes.ts';
import type { Issue } from './issue.ts';

/** The statuses a later call may pass: a definition, the guide's row of action retry. */
const BUSY_STATUSES = new Set([408, 429, 502, 503, 504]);

/** The statuses that refuse access: a definition, the guide's row of ACCESS_REFUSED. */
const ACCESS_STATUSES = new Set([401, 403]);

/**
 * The codes of no connection and of a timeout: a definition, from Node's common system errors
 * and dns codes (nodejs.org/api/errors.html, nodejs.org/api/dns.html), and the connect and
 * timeout errors of undici, which fetch keeps as its cause.
 */
const NETWORK_CODES = new Set([
  'ECONNABORTED',
  'ECONNREFUSED',
  'ECONNRESET',
  'EAI_AGAIN',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'ENOTFOUND',
  'ETIMEDOUT',
  'UND_ERR_BODY_TIMEOUT',
  'UND_ERR_CONNECT_TIMEOUT',
  'UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_SOCKET',
]);

/**
 * @param error - any thrown value that is no refusal
 * @param about - what failed, such as the request `GET /apps`, which the message names first
 * @param after - what the message ends with, after its fixed parts, such as the seconds
 * @returns the issue of the first known error of its chain, or INTERNAL_ERROR with action bug
 */
export function issueOf(error: unknown, about?: string, after = ''): Issue<never> {
  const said = (text: string) => `${about === undefined ? '' : `${about}: `}${text}${after}`;
  const known = firstIn(error, link => knownIssue(link, said));
  return known ?? internalError.issue(said('the tool broke on an error it did not expect'));
}

function knownIssue(link: object, said: (text: string) => string) {
  if (isHttpResponse(link)) return statusIssue(link.status, said);
  if (isPathError(link)) {
    return systemRefused.issue(said(`${link.syscall} of ${link.path} failed with ${link.code}`));
  }
  const network = networkOf(link);
  if (network === undefined) return undefined;
  return networkFailed.issue(said(`the server was not reached: ${network}`));
}

function statusIssue(status: number, said: (text: string) => string) {
  if (BUSY_STATUSES.has(status)) return serverBusy.issue(said(`the server responded ${status}`));
  if (ACCESS_STATUSES.has(status)) {
    return accessRefused.issue(said(`the server refused access with ${status}`));
  }
  return serverRefused.issue(said(`the server responded ${status}`));
}

/** A system error on a path, as Node raises it: the call, the path it took, and the code. */
export type PathError = { syscall: string; path: string; code: string };

const isPathError = (link: object): link is PathError =>
  isText(link, 'syscall') && isText(link, 'path') && isText(link, 'code');

/**
 * @param error - any thrown value, such as a refusal that keeps a system error as its cause
 * @returns the first system error on a path along its chain, or undefined
 */
export const pathErrorOf = (error: unknown) =>
  firstIn(error, link => (isPathError(link) ? link : undefined));

// A timeout of the network, RxJS's timeout(), is an error named TimeoutError, with no code.
function networkOf(link: object) {
  if ('code' in link && typeof link.code === 'string' && NETWORK_CODES.has(link.code)) {
    return link.code;
  }
  if ('name' in link && link.name === 'TimeoutError') return 'a timeout';
  return undefined;
}

const isText = (link: object, key: string) =>
  typeof Object.getOwnPropertyDescriptor(link, key)?.value === 'string';

/**
 * The HTTP status of a failed send, for an author who maps a status of a send himself.
 *
 * status: the status of the first HTTP response along the error and its causes.
 *
 * Only an HTTP response counts, such as a fetch Response that a refusal of adx keeps as cause; an
 * error of a child process has a `status` too, its exit code, and gives none.
 *
 * @example if (status(sent.error) === 409) return refuse(stillOpen.issue(`${id} is still open`));
 */
import { firstIn, isHttpResponse } from './cause.ts';

/**
 * @param error - any thrown value
 * @returns the status from 100 to 599, or undefined when no error of the chain is an HTTP response
 */
export function status(error: unknown) {
  return firstIn(error, link => (isHttpResponse(link) ? link.status : undefined));
}

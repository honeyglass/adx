/**
 * A read and a send of a remote, and the check of every response against its schema.
 *
 * read: what `get` answers: tried again on a network error, a 429 or a 503, with a status of
 * `on` answered by its value; the tries run on RxJS.
 * act: the send of `apply`, never tried again, counted on the line of the call.
 * fetched: what `get` of a public remote answers: the bytes or the text at a URL a field
 * named, after its redirects, tried again as a read is, with every refusal at that field.
 *
 * While adx answers a refusal no request goes out: a read or a send then throws Held, and the
 * source that asked for it cannot tell its response. A request that got no whole response is
 * NETWORK_FAILED, whatever the network raised, with that error whole as its cause. A status
 * outside 2xx keeps the response of the server as its cause, so status() reads it, and the guide's
 * table of unmapped errors, in unmapped.ts, picks the code; a response of 2xx that adx cannot read
 * keeps no status, so status() reads no success for a failure. The message of a failed request,
 * a status outside 2xx or a 2xx adx cannot read, ends with the seconds of its last try and with
 * the text the server responded, quoted, its token struck out. A public remote follows a redirect
 * itself, since the network follows none: each hop's URL passes the checks of the first,
 * and all hops of one try share its timeout.
 *
 * @example const ticket = await read(api, ['tickets', id], Ticket, { on: { 404: undefined } });
 */
import { trySync$ } from '@honeyglass/utils/ts';
import {
  defer,
  last,
  lastValueFrom,
  map,
  mergeMap,
  of,
  repeat,
  takeWhile,
  TimeoutError,
} from 'rxjs';
import type { Observable } from 'rxjs';
import type { z } from 'zod';
import {
  atField,
  declaration,
  factsOf,
  Held,
  isRefusing,
  issueOf,
  networkFailed,
  NOTHING_CHANGED,
  quoted,
  refusedWith,
  serverRefused,
  saidPart,
  secondsPart,
  UNKNOWN_STATE,
  urlNotAllowed,
} from '../core/index.ts';
import type { Act, Incoming, Issue, NotPublic, Remote, Request, Unreached } from '../core/index.ts';
import { lineNow } from './line.ts';
import type { Line, Target } from './line.ts';
import { PAUSE_MS, RETRIES } from './limits.ts';

type Path = readonly (string | number)[];
type Query = Record<string, string | number | undefined>;
type On = { readonly [status: number]: unknown };

/** The statuses a read is tried again on; the guide's busy row holds more, but only these wait. */
const AGAIN = new Set([429, 503]);

/** The statuses that lead on to the URL of their `location` (RFC 9110, section 15.4). */
const LEADS_ON = new Set([301, 302, 303, 307, 308]);

type Received = Incoming | Unreached | NotPublic;

const NETWORK_FAILED = factsOf(networkFailed).code;

type Parts = { remote: Remote; path: Path; body: unknown };

const requests = new WeakMap<Request, Parts>();

/**
 * @param method - the method of the request
 * @param parts - the remote that sends it, the path and the body
 * @returns the request, which only act.send sends
 */
export function request(method: Request['method'], parts: Parts): Request {
  const made = { method };
  requests.set(made, parts);
  return made;
}

/**
 * @param remote - the remote that reads
 * @param path - the parts of the path
 * @param schema - the schema of the response
 * @param options - the query, and a value for each status that is no failure here
 * @returns the checked response, or the value of a status `on` names
 * @throws a refusal of the request, action by the guide's table, after the last try
 */
export async function read<S extends z.ZodType, O extends On>(
  remote: Remote,
  path: Path,
  schema: S,
  options: { query?: Query; on?: O },
): Promise<z.output<S> | O[keyof O]> {
  const line = lineReady();
  const target = line.target(remote, 'GET', path, { query: options.query });
  const { on } = options;
  const { response: incoming, ms } = await lastValueFrom(tried(line, target, on));
  if ('unreached' in incoming)
    throw refused(unreachedIssue(incoming, target, ms), incoming.unreached);
  if ('notPublic' in incoming) throw refused(notPublicIssue(incoming, target, ms));
  const status: PropertyKey = incoming.status;
  if (on !== undefined && isKey(on, status)) return valueAt(on, status);
  if (isOk(incoming.status)) return checked(line, incoming, schema, target, ms);
  throw refused(statusIssue(line, incoming, target, ms), incoming);
}

/**
 * The first response that is not busy, or the last one, after RETRIES more tries.
 *
 * Each try subscribes to the request again, after a pause twice the one before. A status that
 * `on` names is a response, even 429 or 503.
 */
function tried(line: Line, target: Target, on: On | undefined) {
  return again(line, target.remote, timed(line, target), on);
}

/** Each subscription of `once` is one try; a try that is not busy, or the last one, answers. */
function again<T extends { response: Received }>(
  line: Line,
  remote: Remote,
  once: Observable<T>,
  on: On | undefined,
) {
  const pause = (count: number) => line.pause(remote, PAUSE_MS * 2 ** (count - 1));
  return once.pipe(
    repeat({ count: RETRIES + 1, delay: pause }),
    takeWhile(({ response }) => isBusy(response, on), true),
    last(),
  );
}

/** Each subscription is one try: its response, or none, and the milliseconds from its start. */
const timed = (line: Line, target: Target) =>
  defer(() => {
    const started = Date.now();
    return line.exchange(target).pipe(map(response => ({ response, ms: Date.now() - started })));
  });

function isBusy(incoming: Received, on: On | undefined) {
  if ('unreached' in incoming) return true;
  if ('notPublic' in incoming) return false;
  if (on !== undefined && isKey(on, incoming.status)) return false;
  return AGAIN.has(incoming.status);
}

export const act: Act = { send };

/**
 * A send that went out and got no response may have taken effect, so it is never tried again.
 *
 * @param label - how the state of a refusal names the request
 * @param made - the request, from post, put, patch or delete
 * @param schema - the schema of the response
 * @returns the checked response
 * @throws a refusal of the request, action by the guide's table
 */
async function send<S extends z.ZodType>(label: string, made: Request, schema: S) {
  const line = lineReady();
  const parts = requests.get(made);
  if (parts === undefined) {
    const issue = declaration.issue('act.send got a request that no remote made');
    throw refusedWith([issue], UNKNOWN_STATE);
  }
  const body = parts.body === undefined ? {} : { body: JSON.stringify(parts.body) };
  const target = line.target(parts.remote, made.method, parts.path, body);
  const sent = line.sending(label);
  const { response: incoming, ms } = await lastValueFrom(timed(line, target));
  if ('unreached' in incoming)
    throw refused(unreachedIssue(incoming, target, ms), incoming.unreached);
  if ('notPublic' in incoming) throw refused(notPublicIssue(incoming, target, ms));
  if (isOk(incoming.status) === false) {
    sent.outcome = 'refused';
    throw refused(statusIssue(line, incoming, target, ms), incoming);
  }
  sent.outcome = 'responded';
  return checked(line, incoming, schema, target, ms);
}

/**
 * @param remote - the public remote that reads
 * @param url - the whole URL a field of the call named
 * @param responseType - whether the call reads the bytes, or the text, which must be UTF-8
 * @param at - that field, where every refusal of the read stands
 * @returns the bytes or the text of the last response, after its redirects
 * @throws a refusal of the read at the field, action by the guide's table, after the last try
 */
export async function fetched(
  remote: Remote,
  url: unknown,
  responseType: unknown,
  options: unknown,
): Promise<Uint8Array | string> {
  const asked = askedOf(url, responseType, options);
  const line = lineReady();
  const { at } = asked;
  line.standsAt(at);
  const reading = { line, remote, at, ...line.limits(remote) };
  const once = defer(() => hopsFrom(reading, asked.url, Date.now(), undefined));
  const {
    response: incoming,
    target,
    ms,
  } = await lastValueFrom(again(line, remote, once, undefined));
  const place = (issue: Issue) => atField(issue, [at]);
  if ('unreached' in incoming) {
    throw refused(place(unreachedIssue(incoming, target, ms)), incoming.unreached);
  }
  if ('notPublic' in incoming) throw refused(place(notPublicIssue(incoming, target, ms)));
  if (isOk(incoming.status) === false) {
    throw refused(place(statusIssue(line, incoming, target, ms)), incoming);
  }
  const { body } = incoming;
  const after = afterPart(target, ms);
  if ('tooLarge' in body) {
    const message = `${target.what} responded with more than ${reading.bytes} bytes${after}`;
    throw refused(place(serverRefused.issue(message)));
  }
  if ('encoding' in body) throw refused(place(encodingIssue(target.what, after, body.encoding)));
  if (asked.responseType === 'bytes') return line.bytes(body);
  const text = line.text(body);
  if (text === undefined) {
    throw refused(
      place(serverRefused.issue(`${target.what} responded with no UTF-8 text${after}`)),
    );
  }
  return text;
}

type Reading = {
  line: Line;
  remote: Remote;
  at: string;
  timeout: number;
  redirects: number;
};

// One try: the first hop, then one per redirect, each with what is left of the timeout. A hop
// whose timeout ran out does not start: the try ends as a request past its time does, and its
// message names the first URL alone, since no request went to the next one.
function hopsFrom(
  reading: Reading,
  address: string,
  started: number,
  first: { url: string; count: number } | undefined,
): Observable<{ response: Received; target: Target; ms: number }> {
  const { line, remote, at, timeout, redirects } = reading;
  const left = timeout - (Date.now() - started);
  const target = line.hop(remote, address, left, at, first?.url);
  if (left <= 0) {
    const spent = { ...target, led: undefined };
    return of({ response: { unreached: new TimeoutError() }, target: spent, ms: timeout });
  }
  const count = first?.count ?? 0;
  return line.exchange(target).pipe(
    mergeMap(response => {
      const ms = Date.now() - started;
      const next = 'status' in response ? leadsTo(line, response, target.outgoing.url) : undefined;
      if (next === undefined) return of({ response, target, ms });
      if (count === redirects) {
        const message = `${target.what} led on more than ${redirects} times${afterPart(target, ms)}`;
        throw refused(atField(serverRefused.issue(message), [at]));
      }
      const url = first?.url ?? target.outgoing.url;
      return hopsFrom(reading, next, started, { url, count: count + 1 });
    }),
  );
}

/** The two forms a public read answers in: an allow-list, which only the person widens. */
const RESPONSE_TYPES = new Set(['bytes', 'text']);

// A tool without types can give anything; what no call can fix is the tool's bug. `at` counts
// only as the options' own key, not one a prototype lends them.
function askedOf(url: unknown, responseType: unknown, options: unknown) {
  const own = typeof options === 'object' && options !== null && Object.hasOwn(options, 'at');
  const at: unknown = own ? Reflect.get(options, 'at') : '';
  const read = { url, responseType, at };
  if (isAsked(read)) return read;
  const message = `a get of a public remote takes a URL, 'bytes' or 'text', and { at } with a field, and got ${kindOf(url)}, ${shown(responseType)} and ${shown(at)}`;
  throw refused(declaration.issue(message));
}

// The URL is the caller's, so only its kind shows; the response type and the field are the tool's.
const shown = (value: unknown) =>
  typeof value === 'string' ? JSON.stringify(value) : kindOf(value);

// The kind of a value as a sentence names it: typeof calls null and an array an object.
const kindOf = (value: unknown) => {
  if (value === null || value === undefined) return `${value}`;
  if (Array.isArray(value)) return 'an array';
  return typeof value === 'object' ? 'an object' : `a ${typeof value}`;
};

const isAsked = (read: {
  url: unknown;
  responseType: unknown;
  at: unknown;
}): read is { url: string; responseType: 'bytes' | 'text'; at: string } =>
  typeof read.url === 'string' &&
  typeof read.responseType === 'string' &&
  RESPONSE_TYPES.has(read.responseType) &&
  typeof read.at === 'string' &&
  read.at !== '';

// The URL a redirect leads to, against the one it came from; a location that is no URL
// goes on as it came, so the check of the next hop refuses it.
function leadsTo(line: Line, incoming: Incoming, from: string) {
  const location = incoming.headers.location;
  if (LEADS_ON.has(incoming.status) === false || location === undefined) return undefined;
  return line.leadsTo(location, from) ?? location;
}

function lineReady(): Line {
  const line = lineNow();
  if (isRefusing()) throw new Held();
  return line;
}

// An empty body is no value, as for a 204; the server's other fields are dropped, as Zod does.
// A 2xx adx cannot read is a failed request too: its message ends as that of a refused status.
// A problem of the schema names keys of the server, so each stands quoted whole, after the
// seconds: nothing of the server stands outside quotes, where it could pass for a fixed part.
function checked<S extends z.ZodType>(
  line: Line,
  { body }: Incoming,
  schema: S,
  target: Target,
  ms: number,
): z.output<S> {
  const { what } = target;
  const after = secondsPart(ms);
  if ('tooLarge' in body)
    throw refused(serverRefused.issue(`${what} responded with too much${after}`));
  if ('encoding' in body) throw refused(encodingIssue(what, after, body.encoding));
  const text = line.text(body);
  if (text === undefined) {
    throw refused(serverRefused.issue(`${what} responded with no UTF-8 text${after}`));
  }
  const said = saidPart(text, target.secrets);
  const json = trySync$((): unknown => (text === '' ? undefined : JSON.parse(text)));
  if (json.error !== null) {
    throw refused(serverRefused.issue(`${what} responded with no JSON${after}${said}`), json.error);
  }
  const parsed = schema.safeParse(json.data);
  if (parsed.success) return parsed.data;
  const problems = parsed.error.issues
    .map(issue => `${issue.path.join('.') || 'the response'}: ${issue.message}`)
    .map(quoted)
    .join('; ');
  const message = `${what} responded with what its schema does not take${after}: ${problems}${said}`;
  throw refused(serverRefused.issue(message), parsed.error);
}

// The same request gets the same encoding, so it is not tried again; its name is the server's.
const encodingIssue = (what: string, after: string, encoding: string) =>
  serverRefused.issue(
    `${what} responded in an encoding adx does not read${after}: ${quoted(encoding)}`,
  );

// The status and the seconds first, then what the server said, which a body past the limit, in
// an encoding adx does not read or of no UTF-8 does not give.
function statusIssue(line: Line, incoming: Incoming, target: Target, ms: number) {
  const { body } = incoming;
  const text = 'tooLarge' in body || 'encoding' in body ? undefined : line.text(body);
  const said = text === undefined ? '' : saidPart(text, target.secrets);
  return issueOf(incoming, target.what, `${afterPart(target, ms)}${said}`);
}

// A known cause names itself, such as ECONNREFUSED; any other still got no whole response.
function unreachedIssue({ unreached: error }: Unreached, target: Target, ms: number) {
  const known = issueOf(error, target.what, afterPart(target, ms));
  return known.code === NETWORK_FAILED
    ? known
    : networkFailed.issue(`${target.what}: no whole response came${afterPart(target, ms)}`);
}

// Nothing was sent: the network connects a public request only to a public address. The host of
// the first URL is the caller's; one a redirect led on to is the server's, so it is quoted.
function notPublicIssue({ notPublic }: NotPublic, target: Target, ms: number) {
  const { what, led } = target;
  return urlNotAllowed.issue(
    led === undefined
      ? `${what}: ${notPublic} has no public address${secondsPart(ms)}`
      : `${what}: the host a redirect led on to has no public address${secondsPart(ms)}: ${quoted(led)}`,
  );
}

// The fixed parts end with the seconds; the URL a redirect led on to follows, quoted.
const afterPart = (target: Target, ms: number) =>
  `${secondsPart(ms)}${target.led === undefined ? '' : `, led on to ${quoted(target.led)}`}`;

const isOk = (status: number) => status >= 200 && status <= 299;

const valueAt = <O extends On>(on: O, key: keyof O): O[keyof O] => on[key];

const isKey = <O extends object>(on: O, status: PropertyKey): status is keyof O =>
  Object.hasOwn(on, status);

// A failed request changed nothing the call knows of; after a send, the tool names the sends.
const refused = (issue: Issue, cause?: unknown) => refusedWith([issue], NOTHING_CHANGED, cause);

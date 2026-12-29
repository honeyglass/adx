import { trySync$ } from '@honeyglass/utils/ts';
import {
  declaration,
  factsOf,
  holdIfRefusing,
  issueOf,
  nearestIssues,
  networkFailed,
  NOTHING_CHANGED,
  otherVersionIssue,
  quoted,
  refusedWith,
  safeParse,
  serverRefused,
  saidPart,
  secondsPart,
  timeoutError,
  UNKNOWN_STATE,
  urlNotAllowed,
} from '#core';
import type {
  Act,
  Checked,
  Incoming,
  Issue,
  NotPublic,
  On,
  Remote,
  Request,
  Schema,
  Unreached,
} from '#core';
import { defer, lastValueFrom, mergeMap, once, timed, tries } from './exchange.rxjs.ts';
import type { Observable } from './exchange.rxjs.ts';
import { lineNow } from './line.ts';
import type { Line, Target } from './line.ts';
import { RETRY_STATUSES, REDIRECT_STATUSES, PAUSE_MS, RESPONSE_TYPES, RETRIES } from './limits.ts';

type Path = readonly (string | number)[];
type Query = Record<string, string | number | undefined>;

type Received = Incoming | Unreached | NotPublic;

const NETWORK_FAILED = factsOf(networkFailed).code;

type Parts = { remote: Remote; path: Path; body: unknown };

const requests = new WeakMap<Request, Parts>();

export function request(method: Request['method'], parts: Parts): Request {
  const made = { method };
  requests.set(made, parts);
  return made;
}

export async function read<ResponseSchema extends Schema, Statuses extends On>(
  remote: Remote,
  path: Path,
  schema: ResponseSchema,
  options: { query?: Query; on?: Statuses },
): Promise<Checked<ResponseSchema> | Statuses[keyof Statuses]> {
  const line = lineReady();
  const other = otherVersionIssue('a get of a remote', schema, undefined);
  if (other !== undefined) throw refusedWith([other], UNKNOWN_STATE);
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

function tried(line: Line, target: Target, on: On | undefined) {
  return again(
    line,
    target.remote,
    timed(() => line.exchange(target)),
    on,
  );
}

function again<Value extends { response: Received }>(
  line: Line,
  remote: Remote,
  oneTry: Observable<Value>,
  on: On | undefined,
) {
  const pause = (count: number) => line.pause(remote, PAUSE_MS * 2 ** (count - 1));
  return tries(oneTry, { count: RETRIES + 1, pause, busy: ({ response }) => isBusy(response, on) });
}

function isBusy(incoming: Received, on: On | undefined) {
  if ('unreached' in incoming) return true;
  if ('notPublic' in incoming) return false;
  if (on !== undefined && isKey(on, incoming.status)) return false;
  return RETRY_STATUSES.has(incoming.status);
}

export const act: Act = { send };

// No response is no proof that nothing happened: a second send could do the same thing twice.
async function send<ResponseSchema extends Schema, Statuses extends On>(
  label: string,
  made: Request,
  schema: ResponseSchema,
  options: { on?: Statuses } = {},
): Promise<Checked<ResponseSchema> | Statuses[keyof Statuses]> {
  const line = lineReady();
  const parts = requests.get(made);
  if (parts === undefined) {
    const issue = declaration.issue('act.send got a request that no remote made');
    throw refusedWith([issue], UNKNOWN_STATE);
  }
  const other = otherVersionIssue('act.send', schema, undefined);
  if (other !== undefined) throw refusedWith([other], UNKNOWN_STATE);
  const body = parts.body === undefined ? {} : { body: JSON.stringify(parts.body) };
  const target = line.target(parts.remote, made.method, parts.path, body);
  const sent = line.sending(label);
  const { response: incoming, ms } = await lastValueFrom(timed(() => line.exchange(target)));
  if ('unreached' in incoming)
    throw refused(unreachedIssue(incoming, target, ms), incoming.unreached);
  if ('notPublic' in incoming) throw refused(notPublicIssue(incoming, target, ms));
  const ok = isOk(incoming.status);
  sent.outcome = ok ? 'responded' : 'refused';
  const { on } = options;
  const status: PropertyKey = incoming.status;
  if (on !== undefined && isKey(on, status)) return valueAt(on, status);
  if (ok === false) throw refused(statusIssue(line, incoming, target, ms), incoming);
  return checked(line, incoming, schema, target, ms);
}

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
  const oneTry = defer(() => hopsFrom(reading, asked.url, Date.now(), undefined));
  const {
    response: incoming,
    target,
    ms,
  } = await lastValueFrom(again(line, remote, oneTry, undefined));
  const place = (issue: Issue) => issue.at(at);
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
    const message = `${target.outgoing.what} responded with more than ${reading.bytes} bytes${after}`;
    throw refused(place(serverRefused.issue(message)));
  }
  if ('encoding' in body)
    throw refused(place(encodingIssue(target.outgoing.what, after, body.encoding)));
  if (asked.responseType === 'bytes') return line.bytes(body);
  const text = line.text(body);
  if (text === undefined) {
    throw refused(
      place(serverRefused.issue(`${target.outgoing.what} responded with no UTF-8 text${after}`)),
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
    return once({ response: { unreached: timeoutError() }, target: spent, ms: timeout });
  }
  const count = first?.count ?? 0;
  return mergeMap(line.exchange(target), response => {
    const ms = Date.now() - started;
    const next = 'status' in response ? leadsTo(line, response, target.outgoing.url) : undefined;
    if (next === undefined) return once({ response, target, ms });
    if (count === redirects) {
      const message = `${target.outgoing.what} led on more than ${redirects} times${afterPart(target, ms)}`;
      throw refused(serverRefused.issue(message).at(at));
    }
    const url = first?.url ?? target.outgoing.url;
    return hopsFrom(reading, next, started, { url, count: count + 1 });
  });
}

function askedOf(url: unknown, responseType: unknown, options: unknown) {
  const own = typeof options === 'object' && options !== null && Object.hasOwn(options, 'at');
  const at: unknown = own ? Reflect.get(options, 'at') : '';
  const read = { url, responseType, at };
  if (isAsked(read)) return read;
  const message = `a get of a public remote takes a URL, 'bytes' or 'text', and { at } with a field, and got ${kindOf(url)}, ${shown(responseType)} and ${shown(at)}`;
  throw refused(declaration.issue(message));
}

const shown = (value: unknown) =>
  typeof value === 'string' ? JSON.stringify(value) : kindOf(value);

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

function leadsTo(line: Line, incoming: Incoming, from: string) {
  const location = incoming.headers.location;
  if (REDIRECT_STATUSES.has(incoming.status) === false || location === undefined) return undefined;
  return line.leadsTo(location, from) ?? location;
}

function lineReady(): Line {
  const line = lineNow();
  holdIfRefusing();
  return line;
}

function checked<ResponseSchema extends Schema>(
  line: Line,
  { body }: Incoming,
  schema: ResponseSchema,
  target: Target,
  ms: number,
): Checked<ResponseSchema> {
  const { what } = target.outgoing;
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
  const parsed = safeParse(schema, json.data);
  if (parsed.success) return parsed.data;
  const problems = parsed.error.issues
    .flatMap(nearestIssues)
    .map(issue => `${issue.path.join('.') || 'the response'}: ${issue.message}`)
    .map(quoted)
    .join('; ');
  const message = `${what} responded with what its schema does not take${after}: ${problems}${said}`;
  throw refused(serverRefused.issue(message), parsed.error);
}

const encodingIssue = (what: string, after: string, encoding: string) =>
  serverRefused.issue(
    `${what} responded in an encoding adx does not read${after}: ${quoted(encoding)}`,
  );

function statusIssue(line: Line, incoming: Incoming, target: Target, ms: number) {
  const { body } = incoming;
  const text = 'tooLarge' in body || 'encoding' in body ? undefined : line.text(body);
  const said = text === undefined ? '' : saidPart(text, target.secrets);
  return issueOf(incoming, target.outgoing.what, `${afterPart(target, ms)}${said}`);
}

function unreachedIssue({ unreached: error }: Unreached, target: Target, ms: number) {
  const known = issueOf(error, target.outgoing.what, afterPart(target, ms));
  return known.code === NETWORK_FAILED
    ? known
    : networkFailed.issue(
        `${target.outgoing.what}: no whole response came${afterPart(target, ms)}`,
      );
}

function notPublicIssue({ notPublic }: NotPublic, target: Target, ms: number) {
  const { led } = target;
  const { what } = target.outgoing;
  return urlNotAllowed.issue(
    led === undefined
      ? `${what}: ${notPublic} has no public address${secondsPart(ms)}`
      : `${what}: the host a redirect led on to has no public address${secondsPart(ms)}: ${quoted(led)}`,
  );
}

const afterPart = (target: Target, ms: number) =>
  `${secondsPart(ms)}${target.led === undefined ? '' : `, led on to ${quoted(target.led)}`}`;

const isOk = (status: number) => status >= 200 && status <= 299;

const valueAt = <Statuses extends On>(
  on: Statuses,
  key: keyof Statuses,
): Statuses[keyof Statuses] => on[key];

const isKey = <Statuses extends object>(
  on: Statuses,
  status: PropertyKey,
): status is keyof Statuses => Object.hasOwn(on, status);

const refused = (issue: Issue, cause?: unknown) => refusedWith([issue], NOTHING_CHANGED, cause);

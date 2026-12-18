/**
 * The types of remotes, and the port to the network.
 *
 * Remote, Request, Auth: a server a tool talks to, or the open web, a request that changes
 * something, its token.
 * Act, Mock, RemoteMock, ProgramMock: the send of `apply`, a mock of a test, and its two forms.
 * On: each status mapped to the value `get` or `act.send` answers for it, which remote/ reads too.
 * Network, Address, Outgoing, Incoming, Unreached, NotPublic: the port a remote reaches a server
 * through, a URL as it reads one, a request as it leaves the program, the response of the
 * server, a request that got no whole response, and one to a name with no public address.
 * timeoutError: the error of a request past its time, which node/ and remote/ both raise.
 * noMockLead, kitMark: how the refusal of a request the kit's closed network stops begins and ends.
 * publicAddressOf, withoutUser: the URL a public remote reads, and a URL as a message shows it.
 *
 * The types stand in core/, since command/ types `apply` with Act and invoke with Mock, and
 * remote/ makes the values. publicAddressOf stands here, since remote/ checks each hop with it
 * and files/ the address a field names, before the handler; files/ shows a root's URL too.
 *
 * @example const ticket = await act.send('the new ticket', api.post(path, data), Ticket);
 */
import type { Checked, Schema } from './command.schema.ts';
import { urlNotAllowed } from './issues.ts';
import type { Program } from './program.ts';
import { quoted } from './words.quote.ts';
import { refusedWith } from './refused.ts';
import { NOTHING_CHANGED } from './limits.ts';

type Path = readonly (string | number)[];
type Query = Record<string, string | number | undefined>;
/** Maps a status to the value `get` or `act.send` answers for it, such as `{ 404: undefined }`. */
export type On = { readonly [status: number]: unknown };

export interface Request {
  readonly method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
}

type PathGet = <ResponseSchema extends Schema, const Statuses extends On = {}>(
  path: Path,
  schema: ResponseSchema,
  options?: { query?: Query; on?: Statuses },
) => Promise<Checked<ResponseSchema> | Statuses[keyof Statuses]>;

interface UrlGet {
  (url: string, responseType: 'bytes', options: { at: string }): Promise<Uint8Array>;
  (url: string, responseType: 'text', options: { at: string }): Promise<string>;
}

/**
 * A send of a server remote; `unknown` on a public one and on `Remote` alone, which may be either,
 * so nothing is called on it. Not `never`: it vanishes in a union with a server remote's send and
 * passes for any function. The brackets keep `boolean` from splitting into its two.
 */
type Send<Public extends boolean, Args extends unknown[]> = [Public] extends [false]
  ? (...args: Args) => Request
  : unknown;

/**
 * `out`: each form passes for `Remote`, and `Remote` passes for neither, which the compiler cannot
 * tell from the conditional members alone.
 */
export interface Remote<out Public extends boolean = boolean> {
  get: [Public] extends [true] ? UrlGet : [Public] extends [false] ? PathGet : unknown;
  post: Send<Public, [path: Path, body: unknown]>;
  put: Send<Public, [path: Path, body: unknown]>;
  patch: Send<Public, [path: Path, body: unknown]>;
  delete: Send<Public, [path: Path]>;
}

export interface Auth {}

export interface Act {
  send<ResponseSchema extends Schema, const Statuses extends On = {}>(
    label: string,
    request: Request,
    schema: ResponseSchema,
    options?: { on?: Statuses },
  ): Promise<Checked<ResponseSchema> | Statuses[keyof Statuses]>;
}

export type RemoteMock = { readonly remote: Remote };

export type ProgramMock = { readonly program: Program };

/** The mock of a remote, or of a program a tool declares. */
export type Mock = RemoteMock | ProgramMock;

/** The parts of a URL the WHATWG URL parser reads, the one fetch reads too. */
export type Address = {
  readonly href: string;
  readonly protocol: string;
  readonly origin: string;
  /** The host name with the port, when it is not the default one of the scheme. */
  readonly host: string;
  readonly hostname: string;
  readonly username: string;
  readonly password: string;
  readonly pathname: string;
  readonly search: string;
  readonly hash: string;
};

/**
 * `limit` is the most bytes of response the request reads; `timeout` is in milliseconds. A request
 * that is `public` connects only to a public address: its host, or one its name resolves to.
 */
export type Outgoing = {
  readonly url: string;
  readonly method: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body?: string;
  readonly timeout: number;
  readonly limit: number;
  readonly public: boolean;
};

/**
 * The body: its bytes as the network read them, a text a mock gave, past the limit, or unread,
 * in an encoding adx does not read, named as the server wrote it.
 *
 * An Incoming has a status and headers, so the guide's table of unmapped errors reads it as an
 * HTTP response when a refusal keeps it as its cause.
 */
export type Incoming = {
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly body:
    { bytes: Uint8Array } | { text: string } | { tooLarge: true } | { encoding: string };
};

/** Any error raised before a whole response came, a timeout or an abort too, kept whole. */
export type Unreached = { readonly unreached: unknown };

/** A public request to a host none of whose addresses is public: nothing was sent. */
export type NotPublic = { readonly notPublic: string };

/** A redirect is answered, never followed. */
export interface Network {
  /** Undefined for a text that is no URL, read against `base` when it is relative. */
  parse(url: string, base?: string): Address | undefined;
  /** Undefined for a host that is a name, not an address, as the parser writes the host. */
  isPublic(host: string): boolean | undefined;
  /** The text of UTF-8 bytes, or undefined for bytes that are no UTF-8. */
  decode(bytes: Uint8Array): string | undefined;
  /** The UTF-8 bytes of a text. */
  encode(text: string): Uint8Array;
  /**
   * One send, whose promise never rejects: every error answers unreached. The timeout of the
   * request, or an abort of `signal` before the answer, ends the request at once with
   * timeoutError() or the reason of the signal, and leaves no socket or timer open.
   */
  send(request: Outgoing, signal: AbortSignal): Promise<Incoming | Unreached | NotPublic>;
}

/**
 * The error of a request past its time: a DOMException named TimeoutError, as fetch raises it.
 *
 * issueOf() reads it as a timeout by that name. node/ raises it for a response that came too
 * late, remote/ for a hop with no time left.
 */
export const timeoutError = () =>
  new DOMException('the request ran past its timeout', 'TimeoutError');

/** @returns the start of the message of a request to the remote that no mock answers */
export const noMockLead = (name: string) => `the remote ${name} has no mock in this test`;

/**
 * @returns the end of that message, with the token the kit closed the network with, so the kit
 * tells it from a refusal a program prints
 */
export const kitMark = (token: string) => ` [kit ${token}]`;

/**
 * The URL of one hop of a public remote, checked by its text: the address the host writes
 * cannot change, while a name is checked where the request connects.
 *
 * A public remote reads only https on port 443, with no user, at an address that is public: an
 * address the host writes is checked by its text, and a name where node/network.ts connects, so
 * no answer of a resolver gets past it.
 *
 * The URL a redirect led on to is the server's text, so its message names the first request
 * as its fixed part and quotes the URL after it.
 *
 * @param address - the whole URL a field of the call named, or one a redirect led to
 * @param network - the parser of the call, and its definition of a public address
 * @param place - the field that named the URL, with the parts below it, where the refusal
 * stands, and the first request of a redirect, such as `GET https://jobs.example.com/1 of the web`
 * @returns the URL as the parser writes it, without its fragment, which is never sent
 * @throws a refusal URL_NOT_ALLOWED at the field for a URL a public remote does not read
 */
export function publicAddressOf(
  address: string,
  network: Network,
  place: { at: readonly [string, ...Path]; from: string | undefined },
) {
  const parsed = address.isWellFormed() ? network.parse(address) : undefined;
  const problem = parsed === undefined ? 'is no URL' : publicProblem(parsed, network);
  if (parsed !== undefined && problem === undefined) return withoutFragment(parsed);
  const said = parsed === undefined ? undefined : withoutUser(parsed);
  const message =
    place.from === undefined
      ? `${said ?? 'the value'} ${problem}`
      : `${place.from}: the URL a redirect led on to ${problem}${said === undefined ? '' : `: ${quoted(said)}`}`;
  throw refusedWith([urlNotAllowed.issue(message).at(place.at)], NOTHING_CHANGED);
}

const withoutFragment = (address: Address) =>
  address.href.slice(0, address.href.length - address.hash.length);

/**
 * A message repeats no user or password: an answer may land in a log. A text that is no URL has
 * no parts to tell them by, so it is not repeated at all.
 *
 * @returns the URL as a message shows it, without its fragment
 */
export const withoutUser = (address: Address) =>
  address.username === '' && address.password === ''
    ? withoutFragment(address)
    : `${address.protocol}//***@${address.host}${address.pathname}${address.search}`;

// An allow-list of one of each: https, its own port, no user, and a public address.
function publicProblem(address: Address, network: Network) {
  if (address.protocol !== 'https:') return 'is no https URL';
  if (address.host !== address.hostname) return 'names a port other than 443';
  if (address.username !== '' || address.password !== '') return 'holds a user or a password';
  if (network.isPublic(address.hostname) === false) return 'is no public address';
  return undefined;
}

/**
 * Where a request of a remote goes, and the token it carries: the one place a request is let out.
 *
 * envUrl, bearer: the address from a variable with a fallback and the hosts it may name, and the
 * token from a variable.
 * Server, Given, made, serverOf: what a remote is, as adx reads it from what the tool gave.
 * addressOf, publicAddressOf, tokenOf, ready: the address of one request to a server or to the
 * open web, the token of its server, and both checked before a call writes a file.
 * setupIssuesOf: what the tool declared of a remote that no call can fix, checked at every start.
 * variablesOf: the variables a remote reads, which `schema` names, never their values.
 * urlVariableOf: the variable that moves the address of a remote, so the test kit points a
 * program at its fake.
 *
 * Nothing is read when a remote is made: its file loads before any call, and each call has its
 * own variables. So envUrl answers a text that stands for the variable, and the call reads it.
 * An address is let out only when its scheme is http or https and it holds no user, query or
 * fragment. A request goes out only when the WHATWG parser, the one fetch reads with, reads its
 * address back as adx built it, so each value stays one part of the path or the query, and none
 * leaves the address of the server. A value that is no well-formed text, such as a lone
 * surrogate, has no encoding, so it is refused there too. A token is a header, so it holds
 * visible ASCII only, and it goes over https, or over plain http only to the machine itself
 * (decision 22): anyone on the way reads plain http. An agent can set a variable per call, and the
 * token goes with every request, so the address from a variable names the host of the fallback
 * or one the tool lists, an allow-list by the host as the parser writes it, port and all
 * (decision 89). Under the test kit, its own check stands in its place: a request reaches only a
 * fake the kit started (decision 86). A public remote reads only https on port 443, with no user,
 * at an address that is public (decision 99): an address the host writes is checked here, by its
 * text, and a name where node/network.ts connects, so no answer of a resolver gets past it. Each
 * limit of a remote is a positive whole number up to adx's own, which holds when it is left out.
 *
 * @example const { url, rel } = addressOf(server, env, network, ['tickets', id], {});
 */
import {
  atField,
  declaration,
  envMissing,
  NOTHING_CHANGED,
  quoted,
  refusedWith,
  urlNotAllowed,
} from '../core/index.ts';
import type { Address, Auth, Issue, Network, Remote } from '../core/index.ts';
import { ANSWER_BYTES, REDIRECTS, TIMEOUT_MS } from './limits.ts';

type Env = Readonly<Record<string, string | undefined>>;
type Query = Readonly<Record<string, string | number | undefined>>;

/** Every key a tool may give, read as given, so the start refuses a mix of the two forms. */
export type Given = {
  [K in 'as' | 'url' | 'auth' | 'public' | 'redirects' | 'seconds' | 'bytes']?: unknown;
};

/** `url` is '' for a public remote; a limit left out holds adx's own. */
export type Server = {
  name: string;
  as: string;
  url: string;
  auth: Auth | undefined;
  public: boolean;
  seconds: number;
  bytes: number;
  redirects: number;
  given: Given;
};

/** The schemes adx sends to: an allow-list, which only the person widens. */
const SCHEMES = new Set(['http:', 'https:']);

/**
 * The hosts of the machine itself, as the WHATWG parser writes them: an allow-list by exact
 * host, so `127.0.0.1.example.com` is none, and only the person widens it.
 */
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/** Visible ASCII, what a header value may hold (RFC 9110, field-vchar without obs-text). */
const TOKEN = /^[\x21-\x7e]+$/;

/** adx's highest value of each limit, which a tool may only lower (decision 99). */
const HIGHEST = { seconds: TIMEOUT_MS / 1_000, bytes: ANSWER_BYTES, redirects: REDIRECTS };

const envUrls = new Map<string, { variable: string; fallback: string; hosts: readonly string[] }>();
const tokens = new WeakMap<Auth, string>();
const servers = new WeakMap<Remote, Server>();

export function envUrl(variable: string, fallback: string, hosts: readonly string[] = []): string {
  const text = `$${variable}, else ${[fallback, ...hosts].join(', ')}`;
  envUrls.set(text, { variable, fallback, hosts });
  return text;
}

export function bearer(variable: string): Auth {
  const auth = {};
  tokens.set(auth, variable);
  return auth;
}

/** Keeps what a remote is beside it, so the remote has the members its declaration names. */
export function made(remote: Remote, name: string, given: Given) {
  servers.set(remote, {
    name,
    as: typeof given.as === 'string' ? given.as : name,
    url: typeof given.url === 'string' ? given.url : '',
    auth: isAuth(given.auth) ? given.auth : undefined,
    public: given.public === true,
    seconds: limitOf(given.seconds, HIGHEST.seconds),
    bytes: limitOf(given.bytes, HIGHEST.bytes),
    redirects: limitOf(given.redirects, HIGHEST.redirects),
    given,
  });
}

export const serverOf = (remote: Remote) => servers.get(remote);

/** @returns each variable of the remote, with what it holds */
export function variablesOf(remote: Remote) {
  const server = servers.get(remote);
  if (server === undefined || server.public) return [];
  const url = envUrls.get(server.url);
  const token = server.auth === undefined ? undefined : tokens.get(server.auth);
  return [
    ...(url === undefined
      ? []
      : [{ variable: url.variable, does: `the address of ${server.name}` }]),
    ...(token === undefined ? [] : [{ variable: token, does: `the token for ${server.name}` }]),
  ];
}

/** @returns the name the tool gave the remote, or undefined for a value remote() did not make */
export const nameOf = (remote: Remote) => servers.get(remote)?.name;

/** @returns the variable of envUrl() the remote reads its address from, or undefined */
export function urlVariableOf(remote: Remote) {
  const server = servers.get(remote);
  return server === undefined ? undefined : envUrls.get(server.url)?.variable;
}

/**
 * @param server - the remote that sends
 * @param env - the variables of the call
 * @param network - the parser of the call, the one its requests go through
 * @param path - the parts of the path below the address of the server
 * @param query - the query; an undefined value is left out
 * @param kit - whether the call runs under the test kit, whose own check decides where it sends
 * @returns the address, and the path below the server, as a fake matches it
 * @throws a refusal URL_NOT_ALLOWED for an address adx does not send to, DECLARATION for a
 * fallback or a fixed address of the tool that is none
 */
export function addressOf(
  server: Server,
  env: Env,
  network: Network,
  path: readonly (string | number)[],
  query: Query,
  kit: boolean,
) {
  const base = baseOf(server, env, network, kit);
  const parts = path.map(part => `${part}`);
  const values = Object.entries(query).flatMap(([key, value]) =>
    value === undefined ? [] : [key, `${value}`],
  );
  if ([...parts, ...values].some(text => text.isWellFormed() === false)) {
    throw refused(urlNotAllowed.issue('a part of the path or the query is no well-formed text'));
  }
  const rel = parts.map(part => `/${encodeURIComponent(part)}`).join('');
  const pairs = Object.entries(query).flatMap(([key, value]) =>
    value === undefined ? [] : [`${encodeURIComponent(key)}=${encodeURIComponent(value)}`],
  );
  const search = pairs.length === 0 ? '' : `?${pairs.join('&')}`;
  const pathname = `${base.pathname.replace(/\/$/, '')}${rel}`;
  const url = `${base.origin}${pathname === '' ? '/' : pathname}${search}`;
  if (parts.includes('') || network.parse(url)?.href !== url) {
    const message = `the path ${JSON.stringify(parts)} holds a part that is no one part of an address`;
    throw refused(urlNotAllowed.issue(message));
  }
  return { url, rel: rel === '' ? '/' : rel };
}

/**
 * @returns the token of the server, or undefined for a remote without one
 * @throws a refusal ENV_MISSING for a variable that is not set or holds no token
 */
export function tokenOf(server: Server, env: Env) {
  if (server.auth === undefined) return undefined;
  const variable = tokens.get(server.auth);
  if (variable === undefined) throw bug(`the auth of ${server.name} was not made by bearer()`);
  const token = env[variable];
  if (token === undefined || token === '')
    throw refused(envMissing.issue(`${variable} is not set`));
  if (TOKEN.test(token) === false) {
    throw refused(envMissing.issue(`${variable} holds characters a token cannot hold`));
  }
  return token;
}

/**
 * @param remote - a remote the tool lists
 * @param network - the parser of the call
 * @returns one DECLARATION issue for a remote no remote() made, a fallback or a fixed address
 * that adx does not send to or that would carry the token over plain http beyond the machine,
 * a listed host that is no host as the parser writes it, and an auth no bearer() made
 */
export function setupIssuesOf(remote: Remote, network: Network): Issue[] {
  const server = servers.get(remote);
  if (server === undefined)
    return [declaration.issue('a remote of the tool was not made by remote()')];
  const shape = [...nameIssues(server), ...limitIssues(server)];
  if (server.public) return [...shape, ...openIssues(server)];
  const auth = server.auth;
  const base = declaredBase(server, network);
  return [
    ...shape,
    ...(server.given.redirects === undefined
      ? []
      : [declaration.issue(`${server.name} has redirects, which only a public remote follows`)]),
    ...(base === undefined ? [declaration.issue(notAddress(server))] : []),
    ...(base !== undefined && exposes(server, base) ? [declaration.issue(exposed(server))] : []),
    ...(envUrls.get(server.url)?.hosts ?? [])
      .filter(host => network.parse(`https://${host}`)?.href !== `https://${host}/`)
      .map(host => declaration.issue(notHost(server, host))),
    ...(auth === undefined || tokens.has(auth)
      ? []
      : [declaration.issue(`the auth of ${server.name} was not made by bearer()`)]),
  ];
}

// `as` is the word in a sentence to the caller (decision 93), so it is required; `public` is
// true or left out, since false would read as a remote of either form.
const nameIssues = ({ name, given }: Server) => [
  ...(typeof given.as === 'string' && given.as !== ''
    ? []
    : [declaration.issue(`${name} has no as, the words a message names it by`)]),
  ...(given.public === undefined || given.public === true
    ? []
    : [declaration.issue(`${name} has public, which is true or left out`)]),
];

// A public remote reads what any address holds, so it carries no token and has no address.
function openIssues(server: Server) {
  const { url, auth } = server.given;
  return [
    ...(url === undefined
      ? []
      : [declaration.issue(`${server.name} is public and has a url: it takes the whole address`)]),
    ...(auth === undefined
      ? []
      : [declaration.issue(`${server.name} is public and has an auth: it sends no token`)]),
  ];
}

// The checked keys only: redirects of a remote that is not public is refused on its own.
function limitIssues(server: Server) {
  const keys = server.public ? LIMITS : LIMITS.filter(key => key !== 'redirects');
  return keys.flatMap(key => {
    const value = server.given[key];
    if (value === undefined || isLimit(value, HIGHEST[key])) return [];
    const said = typeof value === 'number' ? `${value}` : `a ${typeof value}`;
    const message = `${server.name} has ${key} ${said}, and adx takes a whole number from 1 to ${HIGHEST[key]}`;
    return [declaration.issue(message)];
  });
}

const LIMITS = ['seconds', 'bytes', 'redirects'] as const;

const isLimit = (value: unknown, highest: number): value is number =>
  Number.isSafeInteger(value) && typeof value === 'number' && value >= 1 && value <= highest;

// A limit the start refuses never reaches a call, so here it only stands in for adx's own.
const limitOf = (value: unknown, highest: number) => (isLimit(value, highest) ? value : highest);

const isAuth = (value: unknown): value is Auth => typeof value === 'object' && value !== null;

/**
 * The address of one hop of a public remote, checked by its text: the address the host writes
 * cannot change, while a name is checked where the request connects.
 *
 * The address a redirect led on to is the server's text, so its message names the first request
 * as its fixed part and quotes the address after it (decision 100).
 *
 * @param address - the whole address a field of the call named, or one a redirect led to
 * @param network - the parser of the call, and its definition of a public address
 * @param place - the field that named the address, where the refusal stands, and the first
 * request of a redirect, such as `GET https://jobs.example.com/1 of the web`
 * @returns the address as the parser writes it, without its fragment, which is never sent
 * @throws a refusal URL_NOT_ALLOWED at the field for an address a public remote does not read
 */
export function publicAddressOf(
  address: string,
  network: Network,
  place: { at: string; from: string | undefined },
) {
  const parsed = address.isWellFormed() ? network.parse(address) : undefined;
  const url = parsed?.href.slice(0, parsed.href.length - parsed.hash.length);
  const problem = parsed === undefined ? 'is no address' : publicProblem(parsed, network);
  if (problem === undefined && url !== undefined) return url;
  const message =
    place.from === undefined
      ? `${url ?? JSON.stringify(address)} ${problem}`
      : `${place.from}: the address a redirect led on to ${problem}: ${quoted(url ?? address)}`;
  throw refused(atField(urlNotAllowed.issue(message), [place.at]));
}

// An allow-list of one of each: https, its own port, no user, and a public address.
function publicProblem(address: Address, network: Network) {
  if (address.protocol !== 'https:') return 'is no https address';
  if (address.host !== address.hostname) return 'names a port other than 443';
  if (address.username !== '' || address.password !== '') return 'holds a user or a password';
  if (network.isPublic(address.hostname) === false) return 'is no public address';
  return undefined;
}

/**
 * The check of a call before it writes a file, so a send that cannot leave refuses first.
 *
 * @throws as addressOf and tokenOf do for the address and the token of the server
 */
export function ready(server: Server, env: Env, network: Network, kit: boolean) {
  if (server.public) return;
  baseOf(server, env, network, kit);
  tokenOf(server, env);
}

// A variable is the caller's, so its address is refused as a fix; the tool's own is a bug.
function baseOf(server: Server, env: Env, network: Network, kit: boolean): Address {
  const declared = envUrls.get(server.url);
  const given = declared === undefined ? undefined : env[declared.variable];
  if (declared !== undefined && given !== undefined) {
    const base = givenBase(server, declared.variable, network.parse(given));
    return kit ? base : listedBase(server, declared, base, network);
  }
  const base = declaredBase(server, network);
  if (base === undefined) throw bug(notAddress(server));
  if (exposes(server, base)) throw bug(exposed(server));
  return base;
}

// The host of the fallback and each the tool lists, port and all, and no other (decision 89).
function listedBase(
  server: Server,
  declared: { variable: string; hosts: readonly string[] },
  base: Address,
  network: Network,
) {
  const fallback = declaredBase(server, network);
  const hosts = fallback === undefined ? declared.hosts : [fallback.host, ...declared.hosts];
  if (hosts.includes(base.host)) return base;
  const message = `${declared.variable} names the host ${base.host}, and ${server.name} sends only to ${hosts.join(', ')}`;
  throw refused(urlNotAllowed.issue(message));
}

function givenBase(server: Server, variable: string, parsed: Address | undefined) {
  const base = allowed(parsed);
  if (base === undefined) {
    const message = `${variable} names no http or https address without user, query or fragment`;
    throw refused(urlNotAllowed.issue(message));
  }
  if (exposes(server, base)) {
    const message = `${variable} names ${base.origin}, and the token of ${server.name} ${TOKEN_ROUTES}`;
    throw refused(urlNotAllowed.issue(message));
  }
  return base;
}

// A remote with a token sends it with every request, so its address decides who can read it.
const exposes = (server: Server, base: Address) =>
  server.auth !== undefined && carriesToken(base) === false;

// An allow-list: https, or http to the machine itself; a scheme added to SCHEMES carries none.
const carriesToken = (base: Address) =>
  base.protocol === 'https:' || (base.protocol === 'http:' && LOOPBACK_HOSTS.has(base.hostname));

const TOKEN_ROUTES = `goes only over https, or over http to ${[...LOOPBACK_HOSTS].join(', ')}`;

const exposed = (server: Server) =>
  `the address of ${server.name} may carry no token: its token ${TOKEN_ROUTES}`;

const declaredBase = (server: Server, network: Network) =>
  allowed(network.parse(envUrls.get(server.url)?.fallback ?? server.url));

const notHost = (server: Server, host: string) =>
  `${server.name} lists ${JSON.stringify(host)}, which is no host as an address writes it, such as staging.example.com`;

const notAddress = (server: Server) =>
  `the address of ${server.name} is no http or https address without user, query or fragment`;

const allowed = (address: Address | undefined) =>
  address !== undefined &&
  SCHEMES.has(address.protocol) &&
  address.username === '' &&
  address.password === '' &&
  address.search === '' &&
  address.hash === ''
    ? address
    : undefined;

const refused = (issue: Issue) => refusedWith([issue], NOTHING_CHANGED);

const bug = (message: string) => refused(declaration.issue(message));

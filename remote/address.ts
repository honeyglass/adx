import { declaration, NOTHING_CHANGED, refusedWith, urlNotAllowed } from '#core';
import type { Address, Auth, Issue, Network, Remote } from '#core';
import { HIGHEST, LIMIT_KEYS, LOOPBACK_HOSTS, SCHEMES, TOKEN_CHARACTERS } from './limits.ts';
import { envMissing } from './issues.ts';

type Env = Readonly<Record<string, string | undefined>>;
type Query = Readonly<Record<string, string | number | undefined>>;

export type Given = {
  [Key in 'label' | 'url' | 'auth' | 'public' | 'redirects' | 'timeout' | 'bytes']?: unknown;
};

export type Server = {
  name: string;
  label: string;
  url: string;
  auth: Auth | undefined;
  public: boolean;
  timeout: number;
  bytes: number;
  redirects: number;
  given: Given;
};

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

export function made(remote: Remote, name: string, given: Given) {
  servers.set(remote, {
    name,
    label: typeof given.label === 'string' ? given.label : name,
    url: typeof given.url === 'string' ? given.url : '',
    auth: isAuth(given.auth) ? given.auth : undefined,
    public: given.public === true,
    timeout: limitOf(given.timeout, HIGHEST.timeout),
    bytes: limitOf(given.bytes, HIGHEST.bytes),
    redirects: limitOf(given.redirects, HIGHEST.redirects),
    given,
  });
}

export const serverOf = (remote: Remote) => servers.get(remote);

export function variablesOf(remote: Remote) {
  const server = servers.get(remote);
  if (server === undefined || server.public) return [];
  const url = envUrls.get(server.url);
  const token = server.auth === undefined ? undefined : tokens.get(server.auth);
  return [
    ...(url === undefined
      ? []
      : [{ variable: url.variable, description: `the URL of ${server.name}` }]),
    ...(token === undefined
      ? []
      : [{ variable: token, description: `the token for ${server.name}` }]),
  ];
}

export const nameOf = (remote: Remote) => servers.get(remote)?.name;

export function urlVariableOf(remote: Remote) {
  const server = servers.get(remote);
  return server === undefined ? undefined : envUrls.get(server.url)?.variable;
}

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
    const message = `the path ${JSON.stringify(parts)} holds a part that is no one part of a URL`;
    throw refused(urlNotAllowed.issue(message));
  }
  return { url, rel: rel === '' ? '/' : rel };
}

export function tokenOf(server: Server, env: Env) {
  if (server.auth === undefined) return undefined;
  const variable = tokens.get(server.auth);
  if (variable === undefined) throw bug(`the auth of ${server.name} was not made by bearer()`);
  const token = env[variable];
  if (token === undefined || token === '')
    throw refused(envMissing.issue(`${variable} is not set`));
  if (TOKEN_CHARACTERS.test(token) === false) {
    throw refused(envMissing.issue(`${variable} holds characters a token cannot hold`));
  }
  return token;
}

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

const nameIssues = ({ name, given }: Server) => [
  ...(typeof given.label === 'string' && given.label !== ''
    ? []
    : [declaration.issue(`${name} has no label, the words a message names it by`)]),
  ...(given.public === undefined || given.public === true
    ? []
    : [declaration.issue(`${name} has public, which is true or left out`)]),
];

function openIssues(server: Server) {
  const { url, auth } = server.given;
  return [
    ...(url === undefined
      ? []
      : [declaration.issue(`${server.name} is public and has a url: it takes the whole URL`)]),
    ...(auth === undefined
      ? []
      : [declaration.issue(`${server.name} is public and has an auth: it sends no token`)]),
  ];
}

function limitIssues(server: Server) {
  const keys = server.public ? LIMIT_KEYS : LIMIT_KEYS.filter(key => key !== 'redirects');
  return keys.flatMap(key => {
    const value = server.given[key];
    if (value === undefined || isLimit(value, HIGHEST[key])) return [];
    const said = typeof value === 'number' ? `${value}` : `a ${typeof value}`;
    const message = `${server.name} has ${key} ${said}, and adx takes a whole number from 1 to ${HIGHEST[key]}`;
    return [declaration.issue(message)];
  });
}

const isLimit = (value: unknown, highest: number): value is number =>
  Number.isSafeInteger(value) && typeof value === 'number' && value >= 1 && value <= highest;

const limitOf = (value: unknown, highest: number) => (isLimit(value, highest) ? value : highest);

const isAuth = (value: unknown): value is Auth => typeof value === 'object' && value !== null;

export function ready(server: Server, env: Env, network: Network, kit: boolean) {
  if (server.public) return;
  baseOf(server, env, network, kit);
  tokenOf(server, env);
}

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
    const message = `${variable} names no http or https URL without user, query or fragment`;
    throw refused(urlNotAllowed.issue(message));
  }
  if (exposes(server, base)) {
    const message = `${variable} names ${base.origin}, and the token of ${server.name} ${TOKEN_ROUTES}`;
    throw refused(urlNotAllowed.issue(message));
  }
  return base;
}

const exposes = (server: Server, base: Address) =>
  server.auth !== undefined && carriesToken(base) === false;

const carriesToken = (base: Address) =>
  base.protocol === 'https:' || (base.protocol === 'http:' && LOOPBACK_HOSTS.has(base.hostname));

const TOKEN_ROUTES = `goes only over https, or over http to ${[...LOOPBACK_HOSTS].join(', ')}`;

const exposed = (server: Server) =>
  `the URL of ${server.name} may carry no token: its token ${TOKEN_ROUTES}`;

const declaredBase = (server: Server, network: Network) =>
  allowed(network.parse(envUrls.get(server.url)?.fallback ?? server.url));

const notHost = (server: Server, host: string) =>
  `${server.name} lists ${JSON.stringify(host)}, which is no host as a URL writes it, such as staging.example.com`;

const notAddress = (server: Server) =>
  `the URL of ${server.name} is no http or https URL without user, query or fragment`;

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

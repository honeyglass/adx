/**
 * A mock server of a test: a table of routes that responds in place of the server of a remote.
 *
 * Json, Reply, reply, mock, routed: a JSON value, a response with a status, the mock of one
 * remote, and the same for a remote of either form.
 * mockResponse: what a mock responds to one request.
 * heard: a mock that responds as another, and tells the test kit each route it responds to.
 *
 * A route is a method and a path below the URL of the remote, such as `GET /apps/shop-web`,
 * each part as the request encodes it; the query is no part of it. A JSON value responds 200, a
 * reply its status, body and headers, and a route the table lacks 404, as a server does for a
 * path it does not know. A public remote has no URL of its own, so its routes name the whole
 * URL, query and all, as `GET https://jobs.example.com/1`; a text responds as itself and bytes
 * as bytes, since such a remote reads no JSON. Nothing is checked when a mock is made: a test
 * makes it before the call runs.
 *
 * @example const busy = mock(api, { [`GET ${project}/tickets`]: reply(503) });
 */
import type { Incoming, Remote, RemoteMock } from '../core/index.ts';
import { serverOf } from './address.ts';

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

export interface Reply {
  readonly status: number;
}

type Headers = Readonly<Record<string, string>>;
type Route = Json | Uint8Array | Reply;

const replies = new WeakMap<object, { body: Json | undefined; headers: Headers }>();
const tables = new WeakMap<RemoteMock, unknown>();
const hearers = new WeakMap<RemoteMock, (route: string) => void>();

/** Each header name in lower case, as the network writes it, which is how adx reads it. */
export function reply(status: number, body?: Json, headers: Headers = {}): Reply {
  const made = { status };
  const named = Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value]);
  replies.set(made, { body, headers: Object.fromEntries(named) });
  return made;
}

export function mock(remote: Remote<false>, routes: Record<string, Json | Reply>): RemoteMock;
export function mock(
  remote: Remote<true>,
  routes: Record<string, string | Uint8Array | Reply>,
): RemoteMock;
export function mock(remote: Remote, routes: Record<string, Route>): RemoteMock {
  return routed(remote, routes);
}

/**
 * The mock of a remote of either form, for the test kit, whose own mock() takes a program too.
 * The routes are kept as given and read when a request asks: a value that is no table has none.
 */
export function routed(remote: Remote, routes: unknown): RemoteMock {
  const made = { remote };
  tables.set(made, routes);
  return made;
}

/**
 * The test kit sees through it which requests a call sent, such as a POST in a dry run.
 *
 * @param made - a mock a test made
 * @param hear - gets each route the mock responds to, such as `POST /tickets`
 * @returns a mock of the same remote that responds from the same routes
 */
export function heard(made: RemoteMock, hear: (route: string) => void): RemoteMock {
  const copy = { remote: made.remote };
  tables.set(copy, tables.get(made));
  hearers.set(copy, hear);
  return copy;
}

/**
 * @param made - the mock of the remote the request goes to
 * @param method - the method of the request
 * @param rel - the path below the URL of the remote, or the whole URL of a public one
 * @returns the response of its route
 */
export async function mockResponse(
  made: RemoteMock,
  method: string,
  rel: string,
): Promise<Incoming> {
  const table = tables.get(made);
  const routes: Record<string, unknown> = isTable(table) ? table : {};
  const route = `${method} ${rel}`;
  const open = serverOf(made.remote)?.public === true;
  hearers.get(made)?.(route);
  if (Object.hasOwn(routes, route) === false) {
    return response(404, contentOf({ error: `no route ${route}` }, open), {});
  }
  const value = routes[route];
  if (isReply(value)) {
    const { body, headers } = replies.get(value) ?? { body: undefined, headers: {} };
    return response(value.status, contentOf(body, open), headers);
  }
  return response(200, contentOf(value ?? null, open), {});
}

const isTable = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

// The one form of route that is no JSON: Uint8Array is a name of the language, not of Node.
const isBytes = (value: unknown): value is Uint8Array => value instanceof Uint8Array;

const isReply = (value: unknown): value is Reply =>
  typeof value === 'object' && value !== null && replies.has(value);

// A public remote reads text and bytes as they came; a server responds with JSON, and no body is no
// value. The content type says which, as a server would.
function contentOf(value: unknown, open: boolean) {
  if (isBytes(value)) return { body: { bytes: value }, type: 'application/octet-stream' };
  if (open && typeof value === 'string') {
    return { body: { text: value }, type: 'text/plain; charset=utf-8' };
  }
  const text = value === undefined ? '' : JSON.stringify(value);
  return { body: { text }, type: 'application/json' };
}

// A header the test gives stands over the content type of the mock.
const response = (
  status: number,
  content: { body: Incoming['body']; type: string },
  headers: Headers,
): Incoming => ({
  status,
  headers: { 'content-type': content.type, ...headers },
  body: content.body,
});

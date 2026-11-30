/**
 * A fake server of a test: a table of routes that answers in place of the server of a remote.
 *
 * Json, Reply, reply, fake, routed: a JSON value, an answer with a status, the fake of one
 * remote, and the same for a remote of either form.
 * fakeAnswer: what a fake answers one request.
 * heard: a fake that answers as another, and tells the test kit each route it answers.
 *
 * A route is a method and a path below the address of the remote, such as `GET /apps/shop-web`,
 * each part as the request encodes it; the query is no part of it. A JSON value answers 200, a
 * reply its status, body and headers, and a route the table lacks 404, as a server does for a
 * path it does not know. A public remote has no address of its own, so its routes name the whole
 * address, query and all, as `GET https://jobs.example.com/1`; a text answers as itself and bytes
 * as bytes, since such a remote reads no JSON (decision 99). Nothing is checked when a fake is
 * made: a test makes it before the call runs.
 *
 * @example const busy = fake(api, { [`GET ${project}/tickets`]: reply(503) });
 */
import type { Incoming, Remote, RemoteFake } from '../core/index.ts';
import { serverOf } from './address.ts';

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

export interface Reply {
  readonly status: number;
}

type Headers = Readonly<Record<string, string>>;
type Route = Json | Uint8Array | Reply;

const replies = new WeakMap<object, { body: Json | undefined; headers: Headers }>();
const tables = new WeakMap<RemoteFake, unknown>();
const hearers = new WeakMap<RemoteFake, (route: string) => void>();

/** Each header name in lower case, as the network writes it, which is how adx reads it. */
export function reply(status: number, body?: Json, headers: Headers = {}): Reply {
  const made = { status };
  const named = Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value]);
  replies.set(made, { body, headers: Object.fromEntries(named) });
  return made;
}

export function fake(remote: Remote<false>, routes: Record<string, Json | Reply>): RemoteFake;
export function fake(
  remote: Remote<true>,
  routes: Record<string, string | Uint8Array | Reply>,
): RemoteFake;
export function fake(remote: Remote, routes: Record<string, Route>): RemoteFake {
  return routed(remote, routes);
}

/**
 * The fake of a remote of either form, for the test kit, whose own fake() takes a program too.
 * The routes are kept as given and read when a request asks: a value that is no table has none.
 */
export function routed(remote: Remote, routes: unknown): RemoteFake {
  const made = { remote };
  tables.set(made, routes);
  return made;
}

/**
 * The test kit sees through it which requests a call sent, such as a POST in a dry run.
 *
 * @param made - a fake a test made
 * @param hear - gets each route the fake answers, such as `POST /tickets`
 * @returns a fake of the same remote that answers from the same routes
 */
export function heard(made: RemoteFake, hear: (route: string) => void): RemoteFake {
  const copy = { remote: made.remote };
  tables.set(copy, tables.get(made));
  hearers.set(copy, hear);
  return copy;
}

/**
 * @param made - the fake of the remote the request goes to
 * @param method - the method of the request
 * @param rel - the path below the address of the remote, or the whole address of a public one
 * @returns the answer of its route
 */
export async function fakeAnswer(made: RemoteFake, method: string, rel: string): Promise<Incoming> {
  const table = tables.get(made);
  const routes: Record<string, unknown> = isTable(table) ? table : {};
  const route = `${method} ${rel}`;
  const open = serverOf(made.remote)?.public === true;
  hearers.get(made)?.(route);
  if (Object.hasOwn(routes, route) === false) {
    return answer(404, contentOf({ error: `no route ${route}` }, open), {});
  }
  const value = routes[route];
  if (isReply(value)) {
    const { body, headers } = replies.get(value) ?? { body: undefined, headers: {} };
    return answer(value.status, contentOf(body, open), headers);
  }
  return answer(200, contentOf(value ?? null, open), {});
}

const isTable = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

// The one form of route that is no JSON: Uint8Array is a name of the language, not of Node.
const isBytes = (value: unknown): value is Uint8Array => value instanceof Uint8Array;

const isReply = (value: unknown): value is Reply =>
  typeof value === 'object' && value !== null && replies.has(value);

// A public remote reads text and bytes as they came; a server answers JSON, and no body is no
// value. The content type says which, as a server would.
function contentOf(value: unknown, open: boolean) {
  if (isBytes(value)) return { body: { bytes: value }, type: 'application/octet-stream' };
  if (open && typeof value === 'string') {
    return { body: { text: value }, type: 'text/plain; charset=utf-8' };
  }
  const text = value === undefined ? '' : JSON.stringify(value);
  return { body: { text }, type: 'application/json' };
}

// A header the test gives stands over the content type of the fake.
const answer = (
  status: number,
  content: { body: Incoming['body']; type: string },
  headers: Headers,
): Incoming => ({
  status,
  headers: { 'content-type': content.type, ...headers },
  body: content.body,
});

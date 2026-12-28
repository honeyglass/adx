import type { Incoming, Remote, RemoteMock } from '#core';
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

export function reply(status: number, body?: Json, headers: Headers = {}): Reply {
  const made = { status };
  const named = Object.entries(headers).map(
    ([name, value]) => [name.toLowerCase(), value] as const,
  );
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

export function routed(remote: Remote, routes: unknown): RemoteMock {
  const made = { remote };
  tables.set(made, routes);
  return made;
}

export function heard(made: RemoteMock, hear: (route: string) => void): RemoteMock {
  const copy = { remote: made.remote };
  tables.set(copy, tables.get(made));
  hearers.set(copy, hear);
  return copy;
}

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

const isBytes = (value: unknown): value is Uint8Array => value instanceof Uint8Array;

const isReply = (value: unknown): value is Reply =>
  typeof value === 'object' && value !== null && replies.has(value);

function contentOf(value: unknown, open: boolean) {
  if (isBytes(value)) return { body: { bytes: value }, type: 'application/octet-stream' };
  if (open && typeof value === 'string') {
    return { body: { text: value }, type: 'text/plain; charset=utf-8' };
  }
  const text = value === undefined ? '' : JSON.stringify(value);
  return { body: { text }, type: 'application/json' };
}

const response = (
  status: number,
  content: { body: Incoming['body']; type: string },
  headers: Headers,
): Incoming => ({
  status,
  headers: { 'content-type': content.type, ...headers },
  body: content.body,
});

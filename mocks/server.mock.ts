import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { TestContext } from 'node:test';

export type Routes = Record<string, unknown>;

export type Handler = (request: IncomingMessage, response: ServerResponse) => void;

export function serve(t: TestContext, routes: Routes) {
  return listen(t, (request, response) => answer(routes, request, response));
}

export async function listen(t: TestContext, handle: Handler) {
  const server = createServer(handle);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const address = server.address();
  assert.ok(address !== null && typeof address === 'object');
  return `http://127.0.0.1:${address.port}`;
}

function answer(routes: Routes, request: IncomingMessage, response: ServerResponse) {
  const path = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;
  const route = `${request.method} ${path}`;
  const known = Object.hasOwn(routes, route);
  response.writeHead(known ? 200 : 404, { 'content-type': 'application/json' });
  response.end(JSON.stringify(known ? routes[route] : { error: `no route ${route}` }));
}

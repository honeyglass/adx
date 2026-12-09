/**
 * A server on 127.0.0.1 that answers in place of the server of a remote, for a tool run as a
 * program by the test kit.
 *
 * serve: starts the server on a free port, and answers its URL and the way to close it.
 *
 * The responder the test kit gives makes the response to each request from its method and its
 * path as the request encodes it; the query is no part of the route, as for a mock. The body is
 * handed on as text, for the kit's own route that answers a mocked program, and read up to
 * BODY_BYTES: a longer one is cut there, so the kit's route reads no JSON in it and refuses it.
 *
 * @example const server = await serve((method, path) => mockResponse(made, method, path));
 */
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { $try } from '@honeyglass/utils/ts';
import type { Incoming } from '../core/index.ts';
import { BODY_BYTES } from './limits.ts';

type Responder = (method: string, path: string, body: string) => Promise<Incoming>;

/** @returns the URL of the server, such as http://127.0.0.1:53211, and its close */
export async function serve(responder: Responder) {
  const server = createServer((request, response) => void respond(responder, request, response));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;
  const close = () => {
    server.close();
    server.closeAllConnections();
  };
  return { url: `http://127.0.0.1:${port}`, close };
}

// Started with void, so it answers every error it did not expect itself, as a 500 for the call.
async function respond(responder: Responder, request: IncomingMessage, response: ServerResponse) {
  const path = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;
  const { data, error } = await $try(async () =>
    responder(request.method ?? 'GET', path, await bodyIn(request)),
  );
  if (error !== null) {
    response.writeHead(500, { 'content-type': 'text/plain' });
    response.end(`the mock broke: ${error.message}`);
    return;
  }
  response.writeHead(data.status, data.headers);
  response.end(bodyOf(data.body));
}

// The body as text, read to its end and kept up to the limit.
async function bodyIn(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    if (Buffer.isBuffer(chunk) === false || size >= BODY_BYTES) continue;
    chunks.push(chunk.subarray(0, BODY_BYTES - size));
    size += chunk.length;
  }
  return Buffer.concat(chunks).toString('utf8');
}

// A mock answers text, or the bytes a public remote reads; a body past a limit, or one in an
// encoding adx does not read, it never answers.
function bodyOf(body: Incoming['body']) {
  if ('text' in body) return body.text;
  if ('bytes' in body) return Buffer.from(body.bytes);
  return '';
}

import { Agent as HttpAgent, request as httpRequest, maxHeaderSize } from 'node:http';
import type { IncomingMessage } from 'node:http';
import { Agent as HttpsAgent, request as httpsRequest } from 'node:https';
import { Duplex, pipeline, Readable, Transform } from 'node:stream';
import { createBrotliDecompress, createGunzip, createInflate, createInflateRaw } from 'node:zlib';
import { $try, trySync$ } from '@honeyglass/utils/ts';
import { Refused, timeoutError } from '#core';
import type { Incoming, Network, NotPublic, Outgoing, Unreached } from '#core';
import { isPublic, NoPublicAddress, publicLookup, resolveAll } from './network.public.ts';
import type { Resolve } from './network.public.ts';
import { byteChunks } from './bytes.ts';
import { IDENTITY_ENCODINGS, ACCEPT_ENCODING } from './limits.ts';

// Agents of adx's own: Node's global ones take a proxy from the environment, and
// NODE_TLS_REJECT_UNAUTHORIZED switches their certificate check off; an agent can set both per call.
const HTTP = new HttpAgent();
const HTTPS = new HttpsAgent({ rejectUnauthorized: true });

// A definition: RFC 9110, 15.3.5 (204), 15.4.5 (304) and 8.6 (a length of 0).
const holdsNothing = (response: IncomingMessage) =>
  response.statusCode === 204 ||
  response.statusCode === 304 ||
  response.headers['content-length'] === '0';

// A definition: the content codings of RFC 9110, 8.4.1. Servers send deflate with and without the
// zlib header, so its first bytes say which.
const DECODERS = new Map<string, (head: Buffer) => Transform>([
  ['gzip', () => createGunzip()],
  ['x-gzip', () => createGunzip()],
  ['deflate', head => (isZlib(head) ? createInflate() : createInflateRaw())],
  ['br', () => createBrotliDecompress()],
]);

export const networkWith = (resolve: Resolve): Network => ({
  parse: (url, base) => {
    if (URL.canParse(url, base) === false) return undefined;
    const { href, protocol, origin, host, hostname, username, password, pathname, search, hash } =
      new URL(url, base);
    return { href, protocol, origin, host, hostname, username, password, pathname, search, hash };
  },
  isPublic,
  decode: bytes => {
    const text = trySync$(() => new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    return text.error === null ? text.data : undefined;
  },
  encode: text => new TextEncoder().encode(text),
  send: (request, signal) => send(request, signal, resolve),
});

export const network = networkWith(resolveAll);

async function send(
  request: Outgoing,
  signal: AbortSignal,
  resolve: Resolve,
): Promise<Incoming | Unreached | NotPublic> {
  const ended = new AbortController();
  const timer = setTimeout(() => ended.abort(timeoutError()), request.timeout);
  const abort = () => ended.abort(signal.reason);
  signal.addEventListener('abort', abort);
  if (signal.aborted) abort();
  const { data, error } = await $try(() => exchange(request, resolve, ended.signal));
  clearTimeout(timer);
  signal.removeEventListener('abort', abort);
  ended.abort();
  if (error === null) return data;
  if (error instanceof Refused) throw error;
  return error instanceof NoPublicAddress ? { notPublic: error.host } : { unreached: error };
}

async function exchange(
  request: Outgoing,
  resolve: Resolve,
  signal: AbortSignal,
): Promise<Incoming | Unreached | NotPublic> {
  if (signal.aborted) return { unreached: signal.reason };
  const url = new URL(request.url);
  // Node calls no lookup for a host that is an address, so the lookup below never checks one.
  if (request.public && isPublic(url.hostname) === false) return { notPublic: url.hostname };
  const https = url.protocol === 'https:';
  const length =
    request.body === undefined ? {} : { 'content-length': `${Buffer.byteLength(request.body)}` };
  const options = {
    method: request.method,
    headers: {
      ...request.headers,
      'accept-encoding': ACCEPT_ENCODING,
      ...length,
    },
    agent: https ? HTTPS : HTTP,
    ...(request.public ? { lookup: publicLookup(resolve) } : {}),
  };
  // Unlike fetch, these follow no redirect, so no request goes to a URL adx did not check.
  const call = https ? httpsRequest : httpRequest;
  return new Promise<Incoming | Unreached>((respond, fail) => {
    let answered: IncomingMessage | undefined;
    const sent = call(url, options, response => {
      answered = response;
      void answerTo(respond, fail, response, request);
    });
    sent.on('socket', socket => {
      const start = socket.bytesRead;
      socket.on('data', () => {
        if (socket.bytesRead - start > request.limit + maxHeaderSize) {
          (answered ?? sent).destroy(new PastLimit());
        }
      });
    });
    sent.on('error', error => {
      if (error instanceof PastLimit && answered !== undefined) return;
      fail(error);
    });
    signal.addEventListener(
      'abort',
      () => {
        respond({ unreached: signal.reason });
        sent.destroy();
      },
      { once: true },
    );
    sent.end(request.body);
  });
}

async function answerTo(
  respond: (response: Incoming) => void,
  fail: (error: unknown) => void,
  response: IncomingMessage,
  request: Outgoing,
) {
  const { data, error } = await $try(() => answerOf(response, request));
  if (error !== null) return fail(error);
  respond(data);
}

async function answerOf(response: IncomingMessage, request: Outgoing): Promise<Incoming> {
  const headers = Object.fromEntries(
    Object.entries(response.headers).flatMap(([name, value]) =>
      value === undefined ? [] : [[name, Array.isArray(value) ? value.join(', ') : value]],
    ),
  );
  return { status: response.statusCode ?? 0, headers, body: await bodyOf(response, request) };
}

async function bodyOf(response: IncomingMessage, request: Outgoing): Promise<Incoming['body']> {
  const written = `${response.headers['content-encoding'] ?? ''}`;
  const encoding = written.toLowerCase();
  const decoder = DECODERS.get(encoding);
  if (decoder === undefined && IDENTITY_ENCODINGS.has(encoding) === false) {
    return holdsNothing(response) ? { bytes: new Uint8Array() } : { encoding: written };
  }
  const name = `the response to ${request.what}`;
  const chunks = byteChunks(response, name);
  const body =
    decoder === undefined
      ? chunks
      : byteChunks(
          pipeline(chunks, Duplex.from(decodedBy(decoder)), () => {}),
          name,
        );
  const read = await $try(() => decodedIn(body, request.limit));
  if (read.error instanceof PastLimit) return { tooLarge: true };
  if (read.error !== null) throw read.error;
  return read.data;
}

class PastLimit extends Error {
  constructor() {
    super('the response is past the limit of the request');
    this.name = 'PastLimit';
  }
}

const decodedBy = (decoderOf: (head: Buffer) => Transform) =>
  async function* (source: AsyncIterable<Buffer>) {
    const chunks = source[Symbol.asyncIterator]();
    const head = await headOf(chunks, 2);
    if (head.length === 0) return;
    yield* pipeline(Readable.from(after(head, chunks)), decoderOf(head), () => {});
  };

const isZlib = (head: Buffer) =>
  head.length >= 2 && (head.readUInt8(0) & 0x0f) === 8 && head.readUInt16BE(0) % 31 === 0;

async function headOf(chunks: AsyncIterator<Buffer>, length: number) {
  const taken: Buffer[] = [];
  let count = 0;
  while (count < length) {
    const next = await chunks.next();
    if (next.done === true) break;
    taken.push(next.value);
    count += next.value.length;
  }
  return Buffer.concat(taken);
}

async function* after(head: Buffer, chunks: AsyncIterator<Buffer>) {
  yield head;
  for (let next = await chunks.next(); next.done !== true; next = await chunks.next()) {
    yield next.value;
  }
}

async function decodedIn(
  body: AsyncIterable<Uint8Array>,
  limit: number,
): Promise<Incoming['body']> {
  const chunks: Uint8Array[] = [];
  let length = 0;
  for await (const chunk of body) {
    length += chunk.length;
    if (length > limit) return { tooLarge: true };
    chunks.push(chunk);
  }
  return { bytes: Buffer.concat(chunks) };
}

/**
 * The network of the call, as Node's URL parser and its http and https modules give it.
 *
 * network, networkWith: the port remote/ reaches a server through, and the same port with the
 * resolver of a test in place of the system's, so a test reaches the lookup of a public request.
 *
 * A request follows no redirect: a 3xx is answered as it came, so no request goes to a URL
 * adx did not build. Nor does it go through a proxy the environment names: fetch and Node's own
 * agents take one from HTTP_PROXY once NODE_USE_ENV_PROXY is set, which an agent can set per
 * call, so each request goes through an agent of adx that knows no proxy, and checks every
 * certificate whatever the environment says. It asks for gzip, deflate and br, and reads
 * them decoded, as fetch did: a name in any case, x-gzip as gzip, deflate with or without the
 * zlib header, and an encoded response with no body as empty. Any other encoding is answered at the
 * headers, its body unread: those bytes would not be the response. A request names the tool in
 * `user-agent`, which the request brings. An abort of the signal before the whole response came
 * ends the request, and so does the timeout, which covers the response too. The body is read up to
 * the limit of the request and no further, counted as it comes
 * off the network and once decoded, so a server that sends without end, or bytes that decode to
 * nothing, costs no more than the limit. Every error raised before a whole response came,
 * whatever its name, such as no connection, a timeout, a server that speaks no HTTP or a broken
 * body, is answered as unreached, with the error whole: the request may have reached the server,
 * and no response came back. A public request connects only to a public address: a host that is
 * an address is checked before the connect, a name through publicLookup; a host with none is
 * answered as not public, and nothing is sent.
 *
 * @example const answer = await network.send({ url, method: 'GET', headers, timeout, limit }, signal);
 */
import { Agent as HttpAgent, request as httpRequest, maxHeaderSize } from 'node:http';
import type { IncomingMessage } from 'node:http';
import { Agent as HttpsAgent, request as httpsRequest } from 'node:https';
import { Duplex, pipeline, Readable, Transform } from 'node:stream';
import { createBrotliDecompress, createGunzip, createInflate, createInflateRaw } from 'node:zlib';
import { $try, trySync$ } from '@honeyglass/utils/ts';
import { timeoutError } from '#core';
import type { Incoming, Network, NotPublic, Outgoing, Unreached } from '#core';
import { isPublic, NoPublicAddress, publicLookup, resolveAll } from './network.public.ts';
import type { Resolve } from './network.public.ts';
import { IDENTITY_ENCODINGS, ACCEPT_ENCODING } from './limits.ts';

/**
 * Agents made with no proxy, unlike Node's global ones, which read the environment for one, and
 * one that checks every certificate, which NODE_TLS_REJECT_UNAUTHORIZED cannot switch off.
 */
const HTTP = new HttpAgent();
const HTTPS = new HttpsAgent({ rejectUnauthorized: true });

/**
 * A response that holds no content, whatever its encoding says: a definition, RFC 9110 sections
 * 15.3.5 (204) and 15.4.5 (304), and a length of 0 (8.6).
 */
const holdsNothing = (response: IncomingMessage) =>
  response.statusCode === 204 ||
  response.statusCode === 304 ||
  response.headers['content-length'] === '0';

/**
 * Each encoding adx reads back, with its decoder, chosen by the first bytes of the body. A
 * definition, RFC 9110 section 8.4.1: a name is matched without case, and x-gzip is gzip
 * (8.4.1.3). Servers send deflate both with the zlib header (RFC 1950) and without it, so the
 * first bytes say which; one try and then the other would read a body twice.
 */
const DECODERS = new Map<string, (head: Buffer) => Transform>([
  ['gzip', () => createGunzip()],
  ['x-gzip', () => createGunzip()],
  ['deflate', head => (isZlib(head) ? createInflate() : createInflateRaw())],
  ['br', () => createBrotliDecompress()],
]);

/** @param resolve - every address of a name, from the system or from a test */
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

// The timeout ends the request as an abort of the caller's signal does, and the answer ends it
// too: the end clears the timer and destroys the request, so nothing it opened stays open. Every
// error becomes unreached, a url that is no well-formed URL too; a name with no public address
// answers not public.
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
  return error instanceof NoPublicAddress ? { notPublic: error.host } : { unreached: error };
}

// Node looks up no host that is an address, so a public request checks such a host here, before
// any connect, and its lookup checks a name. An abort is an answer, not an error, so its reason
// stays whole, whatever it is; it answers before it destroys the request, so an error the destroy
// raises comes too late to count.
async function exchange(
  request: Outgoing,
  resolve: Resolve,
  signal: AbortSignal,
): Promise<Incoming | Unreached | NotPublic> {
  if (signal.aborted) return { unreached: signal.reason };
  const url = new URL(request.url);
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
  const call = https ? httpsRequest : httpRequest;
  return new Promise<Incoming | Unreached>((respond, fail) => {
    let answered: IncomingMessage | undefined;
    const sent = call(url, options, response => {
      answered = response;
      void answerTo(respond, fail, response, request.limit);
    });
    // Before the response came the request fails, unreached; after, its body ends past the limit.
    sent.on('socket', socket => {
      const start = socket.bytesRead;
      socket.on('data', () => {
        if (socket.bytesRead - start > request.limit + maxHeaderSize) {
          (answered ?? sent).destroy(new PastLimit());
        }
      });
    });
    // after the response came, the end past the limit reaches `fail` through the body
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

// Started with void, so every error of the body goes to `fail`, whole.
async function answerTo(
  respond: (response: Incoming) => void,
  fail: (error: unknown) => void,
  response: IncomingMessage,
  limit: number,
) {
  const { data, error } = await $try(() => answerOf(response, limit));
  if (error !== null) return fail(error);
  respond(data);
}

async function answerOf(response: IncomingMessage, limit: number): Promise<Incoming> {
  const headers = Object.fromEntries(
    Object.entries(response.headers).flatMap(([name, value]) =>
      value === undefined ? [] : [[name, Array.isArray(value) ? value.join(', ') : value]],
    ),
  );
  return { status: response.statusCode ?? 0, headers, body: await bodyOf(response, limit) };
}

// Two counts hold the limit. Every byte the socket reads counts from the start of the request,
// since the parser takes any number of them and gives few: the head, a run of 1xx responses, the
// chunk framing with its extensions, the trailers, and a body a decoder takes and gives none.
// Its bound is `bytes` plus the head Node bounds itself (http.maxHeaderSize), so a small limit
// still fits a head. The decoded bytes count against `bytes` alone, since a small response can
// unpack without end. An encoding outside the allow-list, a list of several too, is answered
// before any byte of the body is read, unless the response can hold none.
async function bodyOf(response: IncomingMessage, limit: number): Promise<Incoming['body']> {
  // Node strips the spaces and tabs RFC 9110 allows around a value; no other sign is taken off
  const written = `${response.headers['content-encoding'] ?? ''}`;
  const name = written.toLowerCase();
  const decoder = DECODERS.get(name);
  // nothing reads the body, and the end of send() destroys the request with it
  if (decoder === undefined && IDENTITY_ENCODINGS.has(name) === false) {
    return holdsNothing(response) ? { bytes: new Uint8Array() } : { encoding: written };
  }
  // pipeline destroys every stream with an error of one, so the loop below throws it, PastLimit too
  const body =
    decoder === undefined
      ? response
      : pipeline(response, Duplex.from(decodedBy(decoder)), () => {});
  const read = await $try(() => decodedIn(body, limit));
  if (read.error instanceof PastLimit) return { tooLarge: true };
  if (read.error !== null) throw read.error;
  return read.data;
}

/** The error of the count of the socket, which ends the request, so nothing more is read. */
class PastLimit extends Error {
  constructor() {
    super('the response is past the limit of the request');
    this.name = 'PastLimit';
  }
}

// No decoder runs on a body with no bytes, such as a 204 or the response to a HEAD: it would read
// them as a cut stream. Two bytes are enough to tell zlib from raw deflate.
const decodedBy = (decoderOf: (head: Buffer) => Transform) =>
  async function* (source: AsyncIterable<Buffer>) {
    const chunks = source[Symbol.asyncIterator]();
    const head = await headOf(chunks, 2);
    if (head.length === 0) return;
    yield* pipeline(Readable.from(after(head, chunks)), decoderOf(head), () => {});
  };

// RFC 1950: compression method 8 in the low bits of the first byte, and the first two bytes, read
// as one number, a multiple of 31. A raw stream fits both only when it opens with a stored block
// that is not the last and sets padding bits, which RFC 1951 section 3.2.4 ignores, such as 0x78
// 0x01; encoders write those bits as zero, and such a stream would be read as zlib and fail.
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

// Leaving the loop early destroys the streams: nothing more is read.
async function decodedIn(body: Readable, limit: number): Promise<Incoming['body']> {
  const chunks: Uint8Array[] = [];
  let length = 0;
  for await (const chunk of body) {
    length += chunk.length;
    if (length > limit) return { tooLarge: true };
    chunks.push(chunk);
  }
  return { bytes: Buffer.concat(chunks) };
}

import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { maxHeaderSize } from 'node:http';
import { createServer } from 'node:https';
import { createServer as createNetServer } from 'node:net';
import type { Socket } from 'node:net';
import { createServer as createTlsServer } from 'node:tls';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { brotliCompressSync, deflateRawSync, deflateSync, gzipSync } from 'node:zlib';
import { z } from 'zod';
import { read, remote, tool } from '@honeyglass/adx';
import { network } from '@honeyglass/adx/node';
import { scratch, tokensOf } from '../../dist/node/index.js';
import { networkWith } from '../../dist/node/network.js';
import { NoPublicAddress, publicLookup } from '../../dist/node/network.public.js';
import { call, specOf } from '../../dist/tool/index.js';
import { answerIn } from '../utils/answer.ts';
import { listen } from '../../mocks/server.mock.ts';

const request = (url: string, timeout: number, limit: number) => ({
  url,
  method: 'GET',
  headers: { accept: 'application/json' },
  timeout,
  limit,
  public: false,
});

/** A signal nothing aborts, for a request that runs to its answer. */
const signal = new AbortController().signal;

test('a body that stalls after its headers ends at the timeout, unreached', async t => {
  const url = await listen(t, (_, response) => {
    response.writeHead(200, { 'content-type': 'application/json' });
    response.write('[');
  });
  const answer = await network.send(request(url, 200, 1_000), signal);
  assert.ok('unreached' in answer && answer.unreached instanceof Error);
  assert.equal(answer.unreached.name, 'TimeoutError');
});

test('an answer, an abort or the timeout ends the request, and leaves no socket, timer or listener', () => {
  // A server in the process that sends answers only /answer and holds every other connection, so
  // the process ends at once only when each request closed its socket and cleared its timer of a
  // minute. The reason of an abort is no Error here, and comes back as it is.
  const sender = new URL('../../dist/node/network.js', import.meta.url).href;
  const script = `import { getEventListeners, once } from 'node:events';
import { createServer } from 'node:http';
import { network } from ${JSON.stringify(sender)};
const seen = [];
const reason = 'the caller stopped';
const aborting = new AbortController();
const server = createServer((request, response) => {
  seen.push(request.url);
  if (request.url === '/answer') response.end('{}');
  if (request.url === '/abort') aborting.abort(reason);
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const request = path => ({ url: 'http://127.0.0.1:' + server.address().port + path, method: 'GET', headers: {}, timeout: 60000, limit: 100, public: false });
const answering = new AbortController().signal;
const answered = await network.send(request('/answer'), answering);
const aborted = await network.send(request('/abort'), aborting.signal);
const stopped = AbortSignal.abort(reason);
const early = await network.send(request('/early'), stopped);
const timing = new AbortController().signal;
const late = await network.send({ ...request('/late'), timeout: 100 }, timing);
server.close();
const left = [answering, aborting.signal, stopped, timing].map(signal => getEventListeners(signal, 'abort').length);
console.log(JSON.stringify([answered.status, aborted.unreached === reason, early.unreached === reason, late.unreached.name, left, seen]));`;
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
    encoding: 'utf8',
    timeout: 10_000,
  });
  // an abort before the send sends nothing: the server never hears /early
  assert.deepEqual(
    [child.signal, child.stdout.trim()],
    [null, '[200,true,true,"TimeoutError",[0,0,0,0],["/answer","/abort","/late"]]'],
    child.stderr,
  );
});

test('a body past the limit of the request is not read on', async t => {
  const url = await listen(t, (_, response) => response.end('12345678901'));
  const past = await network.send(request(url, 1_000, 10), signal);
  const within = await network.send(request(url, 1_000, 11), signal);
  assert.deepEqual('body' in past ? past.body : past, { tooLarge: true });
  assert.deepEqual('body' in within ? within.body : within, { bytes: Buffer.from('12345678901') });
});

test('a response that is no HTTP is unreached, whatever its error is named', async t => {
  const url = await listen(t, request => void request.socket.end('no http at all\r\n\r\n'));
  const answer = await network.send(request(url, 1_000, 1_000), signal);
  assert.ok('unreached' in answer);
});

test('a response in gzip, deflate or br is decoded, and the limit counts the decoded bytes', async t => {
  const encoders = new Map([
    ['gzip', gzipSync],
    ['deflate', deflateSync],
    ['br', brotliCompressSync],
  ]);
  const asked: (string | undefined)[] = [];
  const url = await listen(t, (request, response) => {
    asked.push(request.headers['accept-encoding']);
    const encoding = (request.url ?? '').slice(1);
    const encode = encoders.get(encoding) ?? gzipSync;
    response.writeHead(200, { 'content-encoding': encoding });
    response.end(encode(Buffer.from(encoding === 'gzip' ? '0'.repeat(10_000) : '{"a":1}')));
  });
  for (const encoding of ['deflate', 'br']) {
    const answer = await network.send(request(`${url}/${encoding}`, 1_000, 100), signal);
    assert.deepEqual(
      'body' in answer ? answer.body : answer,
      { bytes: Buffer.from('{"a":1}') },
      encoding,
    );
  }
  // ten thousand bytes once decoded, far fewer as sent
  const bomb = await network.send(request(`${url}/gzip`, 1_000, 100), signal);
  assert.deepEqual('body' in bomb ? bomb.body : bomb, { tooLarge: true });
  assert.deepEqual(asked, ['gzip, deflate, br', 'gzip, deflate, br', 'gzip, deflate, br']);
});

const bodyIn = (answer: object) => ('body' in answer ? answer.body : answer);

test('an encoded response with no body is its empty body, not a cut stream', async t => {
  const url = await listen(t, (request, response) => {
    // a 204 that names its length, and a second case: a HEAD-like answer in chunks of nothing
    if (request.url === '/none')
      response.writeHead(204, { 'content-encoding': 'gzip', 'content-length': '0' });
    else response.writeHead(200, { 'content-encoding': 'deflate', 'transfer-encoding': 'chunked' });
    response.end();
  });
  for (const path of ['/none', '/chunked']) {
    const answer = await network.send(request(`${url}${path}`, 1_000, 100), signal);
    assert.deepEqual(bodyIn(answer), { bytes: Buffer.alloc(0) }, path);
  }
});

test('the name of an encoding counts in any case, and x-gzip is gzip', async t => {
  const encoders = new Map([
    ['GZIP', gzipSync],
    ['x-gzip', gzipSync],
    ['X-Gzip', gzipSync],
    ['Deflate', deflateSync],
    ['BR', brotliCompressSync],
  ]);
  const url = await listen(t, (request, response) => {
    const encoding = decodeURIComponent((request.url ?? '').slice(1));
    response.writeHead(200, { 'content-encoding': encoding });
    response.end((encoders.get(encoding) ?? gzipSync)(Buffer.from('{"a":1}')));
  });
  for (const encoding of encoders.keys()) {
    const answer = await network.send(request(`${url}/${encoding}`, 1_000, 100), signal);
    assert.deepEqual(bodyIn(answer), { bytes: Buffer.from('{"a":1}') }, encoding);
  }
});

test('deflate without the zlib header is read as raw deflate, and its decoded bytes count', async t => {
  const url = await listen(t, (request, response) => {
    response.writeHead(200, { 'content-encoding': 'deflate' });
    response.end(
      deflateRawSync(Buffer.from(request.url === '/large' ? '0'.repeat(10_000) : '{"a":1}')),
    );
  });
  const answer = await network.send(request(`${url}/small`, 1_000, 100), signal);
  assert.deepEqual(bodyIn(answer), { bytes: Buffer.from('{"a":1}') });
  // a second case: ten thousand bytes once decoded, far fewer as sent
  const large = await network.send(request(`${url}/large`, 1_000, 100), signal);
  assert.deepEqual(bodyIn(large), { tooLarge: true });
});

test('zlib and raw deflate are told apart by both halves of the zlib header', async t => {
  // a raw stream that opens with an empty stored block: a multiple of 31, but no method 8; and
  // one whose stored block sets padding bits: method 8, but no multiple of 31
  const streams = new Map([
    ['/empty', Buffer.from([0, 0, 0, 0xff, 0xff, 1, 3, 0, 0xfc, 0xff, 0x61, 0x62, 0x63])],
    ['/padded', Buffer.from([0x08, 3, 0, 0xfc, 0xff, 0x61, 0x62, 0x63, 1, 0, 0, 0xff, 0xff])],
  ]);
  const url = await listen(t, (request, response) => {
    response.writeHead(200, { 'content-encoding': 'deflate' });
    response.end(streams.get(request.url ?? ''));
  });
  for (const path of streams.keys()) {
    const answer = await network.send(request(`${url}${path}`, 1_000, 100), signal);
    assert.deepEqual(bodyIn(answer), { bytes: Buffer.from('abc') }, path);
  }
});

test('the head of a deflate body is read across chunks, when its first chunk is one byte', async t => {
  const url = await listen(t, (_, response) => {
    const zlib = deflateSync(Buffer.from('{"a":1}'));
    response.writeHead(200, { 'content-encoding': 'deflate' });
    response.write(zlib.subarray(0, 1));
    setTimeout(() => response.end(zlib.subarray(1)), 50);
  });
  const answer = await network.send(request(url, 1_000, 100), signal);
  assert.deepEqual(bodyIn(answer), { bytes: Buffer.from('{"a":1}') });
});

test('an encoding name with signs around it other than spaces is outside the allow-list', async t => {
  // Node takes off the spaces and tabs around a value; a no-break space is part of the name
  const url = await listen(t, (_, response) => {
    response.writeHead(200, { 'content-encoding': '\u00a0gzip\u00a0' });
    response.end(gzipSync(Buffer.from('{"a":1}')));
  });
  const answer = await network.send(request(url, 1_000, 100), signal);
  assert.deepEqual(bodyIn(answer), { encoding: '\u00a0gzip\u00a0' });
});

test('a read whose name has no public address is not tried again: the lookup is asked once', async () => {
  const asked: string[] = [];
  const local = networkWith(async host => {
    asked.push(host);
    return [{ address: '10.0.0.1', family: 4 }];
  });
  const site = remote('site', { label: 'the web', public: true });
  const page = read({
    description: 'reads a page',
    input: z.object({ address: z.string() }),
    example: { address: 'https://example.com/' },
    output: z.object({ text: z.string() }),
    run: async ({ address }) => ({ text: await site.get(address, 'text', { at: 'address' }) }),
  });
  const pages = tool({
    name: 'pages',
    version: '1.0.0',
    description: 'reads',
    remotes: [site],
    commands: { page },
  });
  const made = scratch(undefined);
  const ran = await call(specOf(pages)!, {
    tokens: tokensOf(['page', '--address', 'https://jobs.example/1']),
    tty: false,
    stdin: async () => null,
    env: {},
    home: made.home,
    cwd: made.cwd,
    disk: made.disk,
    scope: made.scope,
    network: local,
    programs: made.programs,
  });
  made.remove();
  const answer = answerIn(ran.stdout, z.unknown());
  assert.deepEqual(
    answer.issues?.map(issue => [issue.code, issue.path]),
    [['URL_NOT_ALLOWED', 'address']],
  );
  assert.deepEqual(asked, ['jobs.example']);
});

test('an encoding adx does not read is answered at the headers, before any byte of the body', async t => {
  const url = await listen(t, (request, response) => {
    const encoding = decodeURIComponent((request.url ?? '').slice(1));
    // the headers alone: a read of the body would wait for the timeout
    response.writeHead(200, { 'content-encoding': encoding });
    response.flushHeaders();
  });
  // one adx never reads, and lists, which adx never decodes, in a second case
  for (const encoding of ['zstd', 'Zstd', 'gzip, gzip', 'gzip, zstd', 'compress']) {
    const started = Date.now();
    const answer = await network.send(request(`${url}/${encoding}`, 2_000, 100), signal);
    assert.deepEqual(bodyIn(answer), { encoding }, encoding);
    assert.ok(Date.now() - started < 1_000, encoding);
  }
});

test('no encoding, an empty one and identity read the body as it came', async t => {
  const url = await listen(t, (request, response) => {
    const encoding = decodeURIComponent((request.url ?? '').slice(1));
    response.writeHead(200, encoding === 'none' ? {} : { 'content-encoding': encoding });
    response.end('{"a":1}');
  });
  for (const encoding of ['none', ' ', 'identity', 'IDENTITY']) {
    const answer = await network.send(request(`${url}/${encoding}`, 1_000, 100), signal);
    assert.deepEqual(bodyIn(answer), { bytes: Buffer.from('{"a":1}') }, encoding);
  }
});

test('a response that can hold no body is empty, whatever its encoding', async t => {
  const url = await listen(t, (request, response) => {
    if (request.url === '/none') response.writeHead(204, { 'content-encoding': 'zstd' });
    else if (request.url === '/same') response.writeHead(304, { 'content-encoding': 'zstd' });
    else response.writeHead(200, { 'content-encoding': 'zstd', 'content-length': '0' });
    response.end();
  });
  for (const path of ['/none', '/same', '/empty']) {
    const answer = await network.send(request(`${url}${path}`, 1_000, 100), signal);
    assert.deepEqual(bodyIn(answer), { bytes: new Uint8Array() }, path);
  }
});

test('a certificate is checked even when NODE_TLS_REJECT_UNAUTHORIZED turns it off', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'adx-tls-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const [key, cert] = [join(directory, 'key.pem'), join(directory, 'cert.pem')];
  const made = spawnSync('openssl', [
    'req',
    '-x509',
    '-newkey',
    'rsa:2048',
    '-nodes',
    '-days',
    '1',
    '-subj',
    '/CN=127.0.0.1',
    '-keyout',
    key,
    '-out',
    cert,
  ]);
  assert.equal(made.status, 0, 'openssl made no certificate');
  let requests = 0;
  const server = createServer({ key: readFileSync(key), cert: readFileSync(cert) }, (_, res) => {
    requests += 1;
    res.end('{}');
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const address = server.address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;
  const before = process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  t.after(() => {
    if (before === undefined) delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
    else process.env.NODE_TLS_REJECT_UNAUTHORIZED = before;
  });
  const answer = await network.send(request(`https://127.0.0.1:${port}`, 2_000, 100), signal);
  assert.deepEqual(['unreached' in answer, requests], [true, 0]);
});

// One address inside each block of the definition and of the allow-list, so leaving out any
// block fails; 255.255.255.255/32 lies inside 240.0.0.0/4 as the registry lists it.
const NOT_PUBLIC = [
  ['0.0.0.0/8', '0.1.2.3'],
  ['10.0.0.0/8', '10.1.2.3'],
  ['100.64.0.0/10', '100.100.1.1'],
  ['127.0.0.0/8', '127.5.5.5'],
  ['169.254.0.0/16', '169.254.169.254'],
  ['172.16.0.0/12', '172.20.1.1'],
  ['192.0.0.0/24', '192.0.0.100'],
  ['192.0.2.0/24', '192.0.2.10'],
  ['192.31.196.0/24', '192.31.196.1'],
  ['192.52.193.0/24', '192.52.193.1'],
  ['192.88.99.0/24', '192.88.99.1'],
  ['192.168.0.0/16', '192.168.5.5'],
  ['192.175.48.0/24', '192.175.48.1'],
  ['198.18.0.0/15', '198.19.1.1'],
  ['198.51.100.0/24', '198.51.100.7'],
  ['203.0.113.0/24', '203.0.113.7'],
  ['224.0.0.0/4', '239.1.1.1'],
  ['240.0.0.0/4', '250.1.1.1'],
  ['255.255.255.255/32', '255.255.255.255'],
  ['2001::/23', '[2001:100::1]'],
  ['2001:db8::/32', '[2001:db8:1::1]'],
  ['2002::/16', '[2002:1::1]'],
  ['2620:4f:8000::/48', '[2620:4f:8000::1]'],
  ['3fff::/20', '[3fff:fff::1]'],
  ['outside 2000::/3: loopback', '[::1]'],
  ['outside 2000::/3: mapped IPv4', '[::ffff:7f00:1]'],
  ['outside 2000::/3: NAT64', '[64:ff9b::a00:1]'],
  ['outside 2000::/3: unique local', '[fd00::1]'],
  ['outside 2000::/3: link-local', '[fe80::1]'],
  ['outside 2000::/3: 1fff::/16', '[1fff::1]'],
  ['outside 2000::/3: 4000::/3', '[4000::1]'],
] as const;

// Just beside the blocks above, so a block drawn too wide fails too.
const PUBLIC = [
  '8.8.8.8',
  '11.0.0.1',
  '100.128.0.1',
  '172.32.0.1',
  '192.0.1.1',
  '198.20.0.1',
  '223.255.255.255',
  '[2001:200::1]',
  '[2003::1]',
  '[2620:4f:8001::1]',
  '[2606:4700::1111]',
  '[3fff:1000::1]',
] as const;

test('a public address lies in IPv6 global unicast outside its special blocks, or in IPv4 outside every special block', () => {
  for (const [block, address] of NOT_PUBLIC) assert.equal(network.isPublic(address), false, block);
  for (const address of PUBLIC) assert.equal(network.isPublic(address), true, address);
  assert.equal(network.isPublic('jobs.example.com'), undefined);
});

test('a public request to a name with no public address is answered as not public, and goes nowhere', async t => {
  let requests = 0;
  const url = await listen(t, (_, response) => {
    requests += 1;
    response.end('{}');
  });
  // localhost resolves to the machine itself; the port of the local server shows nothing was sent
  const local = url.replace('127.0.0.1', 'localhost');
  const answer = await network.send({ ...request(local, 1_000, 100), public: true }, signal);
  assert.deepEqual([answer, requests], [{ notPublic: 'localhost' }, 0]);
});

test('a public request to a host that is no public address answers not public, and nothing is sent', async t => {
  let requests = 0;
  const url = await listen(t, (_, response) => {
    requests += 1;
    response.end('{}');
  });
  const { port } = new URL(url);
  // Node looks up no host that is an address, so the adapter checks these before any connect
  for (const host of ['127.0.0.1', '[::ffff:127.0.0.1]', '0x7f.1', '[::1]']) {
    const literal = { ...request(`http://${host}:${port}/`, 1_000, 100), public: true };
    const answer = await network.send(literal, signal);
    assert.ok('notPublic' in answer, host);
  }
  assert.equal(requests, 0);
});

test('a public request to a name asks the resolver, and goes nowhere when no address is public', async t => {
  let requests = 0;
  const url = await listen(t, (_, response) => {
    requests += 1;
    response.end('{}');
  });
  const asked: string[] = [];
  const local = networkWith(async host => {
    asked.push(host);
    return [
      { address: '10.0.0.1', family: 4 },
      { address: '127.0.0.1', family: 4 },
    ];
  });
  // a name passes the check of a host that is an address, so the lookup checks it
  const named = { ...request(url.replace('127.0.0.1', 'jobs.example'), 1_000, 100), public: true };
  assert.deepEqual(await local.send(named, signal), { notPublic: 'jobs.example' });
  assert.deepEqual([asked, requests], [['jobs.example'], 0]);
  // a second case: an error of the resolver is the request's, unreached, not a refused address
  const failed = new Error('getaddrinfo ENOTFOUND jobs.example');
  const broken = networkWith(async () => {
    throw failed;
  });
  assert.deepEqual(await broken.send(named, signal), { unreached: failed });
  assert.equal(requests, 0);
});

test('a url that is no well-formed URL is unreached, public or not, and throws nothing', async () => {
  for (const open of [false, true]) {
    const answer = await network.send(
      { ...request('no address', 1_000, 100), public: open },
      signal,
    );
    assert.ok('unreached' in answer && answer.unreached instanceof TypeError, `${open}`);
  }
});

test('the lookup of a public request hands on only the public addresses of a name', async () => {
  const mixed = async () => [
    { address: '127.0.0.1', family: 4 },
    { address: '93.184.215.14', family: 4 },
  ];
  const looked = (options: { all: boolean }, resolve = mixed) =>
    new Promise(done =>
      publicLookup(resolve)('jobs.example.com', options, (error, address, family) =>
        done(error === null ? [address, family] : error),
      ),
    );
  assert.deepEqual(await looked({ all: true }), [
    [{ address: '93.184.215.14', family: 4 }],
    undefined,
  ]);
  assert.deepEqual(await looked({ all: false }), ['93.184.215.14', 4]);
  const local = async () => [
    { address: '10.0.0.1', family: 4 },
    { address: '::1', family: 6 },
  ];
  assert.ok((await looked({ all: true }, local)) instanceof NoPublicAddress);
  // only an address that is surely public passes: a name, or an address in another notation, not
  const odd = async () =>
    ['localhost', '0x7f.1', '127.1', '010.0.0.1'].map(address => ({ address, family: 4 }));
  for (const all of [true, false])
    assert.ok((await looked({ all }, odd)) instanceof NoPublicAddress);
});

test("every error of the lookup reaches the request, the resolver's and one of reading its response", async () => {
  const failed = new Error('getaddrinfo ENOTFOUND jobs.example.com');
  const answers = new Map<string, () => Promise<unknown>>([
    ['rejects', async () => Promise.reject(failed)],
    ['an entry with no address', async () => [{ family: 4 }]],
    ['no list', async () => undefined],
  ]);
  for (const [name, resolve] of answers) {
    for (const all of [true, false]) {
      const error = await new Promise(done =>
        publicLookup(resolve as never)('jobs.example.com', { all }, found => done(found)),
      );
      if (name === 'rejects') assert.equal(error, failed, name);
      else assert.ok(error instanceof TypeError, `${name} ${all}`);
    }
  }
});

test('the limit counts the bytes off the network too, so a response that decodes to nothing stops at it', async t => {
  // the zlib header of deflate, then empty stored blocks; raw deflate: the blocks alone; gzip:
  // empty members back to back, its name in capitals too
  const stored = Buffer.concat(
    Array.from({ length: 1_000 }, () => Buffer.from([0, 0, 0, 0xff, 0xff])),
  );
  const members = Buffer.concat(Array.from({ length: 1_000 }, () => gzipSync(Buffer.alloc(0))));
  const streams = new Map([
    ['deflate', { encoding: 'deflate', start: Buffer.from([0x78, 0x9c]), blocks: stored }],
    ['raw deflate', { encoding: 'deflate', start: Buffer.alloc(0), blocks: stored }],
    ['gzip', { encoding: 'gzip', start: Buffer.alloc(0), blocks: members }],
    ['GZIP', { encoding: 'GZIP', start: Buffer.alloc(0), blocks: members }],
  ]);
  for (const [name, { encoding, start, blocks }] of streams) {
    const url = await listen(t, (_, response) => {
      response.writeHead(200, { 'content-encoding': encoding });
      response.write(start);
      const push = () => {
        if (response.destroyed) return;
        response.write(blocks, () => setImmediate(push));
      };
      push();
    });
    const started = Date.now();
    const answer = await network.send(request(url, 5_000, 100), signal);
    assert.deepEqual('body' in answer ? answer.body : answer, { tooLarge: true }, name);
    assert.ok(Date.now() - started < 2_000, name);
  }
});

// A server on 127.0.0.1 that writes each byte by hand, so the framing is the test's alone; it
// counts what it handed to the socket, the most adx could have read.
async function byHand(t: TestContext, answer: (socket: Socket) => void) {
  const sent = { bytes: 0 };
  const server = createNetServer(socket => {
    socket.once('data', () => answer(socket));
    socket.on('error', () => {});
    socket.on('close', () => (sent.bytes += socket.bytesWritten));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const address = server.address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;
  return { url: `http://127.0.0.1:${port}/`, sent };
}

// Writes the piece again and again, each time the socket took the last one, until adx closes it.
const without = (socket: Socket, head: string, piece: string) => {
  socket.write(head);
  const push = () => {
    if (socket.destroyed === false) socket.write(piece, () => setImmediate(push));
  };
  push();
};

const CHUNKED = 'HTTP/1.1 200 OK\r\ntransfer-encoding: chunked\r\nconnection: close\r\n\r\n';
const LIMIT = 10_000;
// the bound of what adx reads off the socket: `bytes`, and the head Node bounds itself
const BOUND = LIMIT + maxHeaderSize;
// one byte with an extension of 16,000 bytes, and one byte in its own chunk
const CHUNKS = new Map([
  ['extension', `1;e=${'x'.repeat(16_000)}\r\nz\r\n`],
  ['one byte', '1\r\nz\r\n'],
]);

test('the chunk framing counts off the socket: an endless run of small chunks stops at the bound', async t => {
  for (const [name, chunk] of CHUNKS) {
    // about 16 KiB a write, so what the server handed on shows what adx read
    const piece = chunk.repeat(Math.ceil(16_384 / chunk.length));
    const { url, sent } = await byHand(t, socket => without(socket, CHUNKED, piece));
    const answer = await network.send(request(url, 10_000, LIMIT), signal);
    assert.deepEqual(bodyIn(answer), { tooLarge: true }, name);
    await new Promise(done => setTimeout(done, 50));
    // past the bound by what the kernel buffers at most, never by megabytes
    assert.ok(sent.bytes < 1_000_000, `${name}: ${sent.bytes}`);
  }
});

test('a chunked response just under the bound is read, and one chunk more is past it', async t => {
  for (const [name, chunk] of CHUNKS) {
    const fits = Math.floor((BOUND - CHUNKED.length - 5) / chunk.length);
    for (const count of [fits, fits + 1]) {
      const whole = `${CHUNKED}${chunk.repeat(count)}0\r\n\r\n`;
      const { url } = await byHand(t, socket => socket.end(whole));
      const answer = await network.send(request(url, 2_000, LIMIT), signal);
      const expected =
        count === fits ? { bytes: Buffer.from('z'.repeat(fits)) } : { tooLarge: true };
      assert.deepEqual(bodyIn(answer), expected, `${name} ${count}`);
    }
  }
});

test('an endless run of 1xx responses before the response stops at the bound, unreached', async t => {
  const early = 'HTTP/1.1 103 Early Hints\r\nlink: </style.css>; rel=preload\r\n\r\n';
  const { url, sent } = await byHand(t, socket => without(socket, '', early.repeat(64)));
  const answer = await network.send(request(url, 10_000, LIMIT), signal);
  assert.ok('unreached' in answer && answer.unreached instanceof Error);
  assert.equal(answer.unreached.name, 'PastLimit');
  await new Promise(done => setTimeout(done, 50));
  assert.ok(sent.bytes < 1_000_000, `${sent.bytes}`);
});

test('over https the bound counts the bytes the TLS socket hands the parser, framing and all', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'adx-tls-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const [key, cert] = [join(directory, 'key.pem'), join(directory, 'cert.pem')];
  const made = spawnSync('openssl', [
    ...['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=127.0.0.1'],
    ...['-addext', 'subjectAltName=IP:127.0.0.1', '-keyout', key, '-out', cert],
  ]);
  assert.equal(made.status, 0, 'openssl made no certificate');
  // each byte by hand in a chunk of its own, six bytes with its framing: since 24.22 Node's own
  // server joins the writes of one tick into one chunk
  const server = createTlsServer({ key: readFileSync(key), cert: readFileSync(cert) }, socket => {
    socket.once('data', (asked: Buffer) => {
      const count = Number(/^GET \/(\d+) /.exec(asked.toString())?.[1]);
      socket.end(`${CHUNKED}${'1\r\nz\r\n'.repeat(count)}0\r\n\r\n`);
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const address = server.address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;
  // adx trusts no certificate the test makes, so a process that trusts this one sends
  const sender = new URL('../../dist/node/network.js', import.meta.url).href;
  const script = `import { network } from ${JSON.stringify(sender)};
const answer = await network.send({ url: process.argv[1], method: 'GET', headers: {}, timeout: 10000, limit: ${LIMIT}, public: false }, new AbortController().signal);
console.log(JSON.stringify('body' in answer ? Object.keys(answer.body) : answer));`;
  const answered = async (count: number) => {
    const child = spawn(
      process.execPath,
      ['--input-type=module', '-e', script, `https://127.0.0.1:${port}/${count}`],
      {
        env: { ...process.env, NODE_EXTRA_CA_CERTS: cert },
      },
    );
    let out = '';
    child.stdout.on('data', (piece: Buffer) => (out += piece.toString()));
    await once(child, 'close');
    return out.trim();
  };
  // 4,000 bytes take 24,071 off the socket, under the bound; 5,000 take 30,071, past it,
  // though the body is half of `bytes`
  assert.equal(await answered(4_000), '["bytes"]');
  assert.equal(await answered(5_000), '["tooLarge"]');
});

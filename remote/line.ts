/**
 * The remotes of one call: its variables, its network or its mocks, and the requests it sent.
 *
 * Line, lineNow: the remotes of a call, and those of the call that runs now.
 * Target, Sent: a request ready to leave, and one a call sent, by its label and its outcome.
 *
 * The line lets a request out only to a remote its tool lists, through the mock a test gave for
 * that remote, else through the network. Before a call writes a file, ready() checks the URL and
 * the token of every remote.
 *
 * Under the test kit, a request reaches only a mock the kit started, so a test never sends to a
 * real server with a token of its samples; the machine itself is no exception, since a tunnel to
 * production lies there too. ADX_MOCKS_ONLY holds the kit's token in a program the kit runs, and
 * closes its network to the kit's mocks. Any caller can set it, so under it a request carries
 * KIT_TOKEN, never the token of the variable.
 *
 * @example return new Line(spec, around, fields).run(() => answeredIn(spec, call));
 */
import { UNSAFE_RUN } from '@honeyglass/utils/ts';
import {
  declaration,
  entered,
  KIT_TOKEN,
  kitOrigins,
  kitMark,
  MOCKS_ONLY_VARIABLE,
  nameIssue,
  noMockLead,
  publicAddressOf,
  refusedWith,
  UNKNOWN_STATE,
  valueOf,
} from '#core';
import type {
  Incoming,
  NotPublic,
  Outgoing,
  Remote,
  RemoteMock,
  Surroundings,
  Unreached,
} from '#core';
import { addressOf, ready, serverOf, tokenOf } from './address.ts';
import { abortable, defer, once, timer } from './exchange.rxjs.ts';
import type { Observable } from './exchange.rxjs.ts';
import type { Server } from './address.ts';
import { mockResponse } from './mock.ts';
import { OUTCOMES } from './limits.ts';

type Query = Readonly<Record<string, string | number | undefined>>;

/**
 * A request ready to leave: what the network sends, the path a mock matches, the tokens a
 * message of its failure strikes out, and the URL a redirect led on to, which is the
 * server's text, so a message quotes it after its fixed parts.
 */
export type Target = {
  remote: Remote;
  outgoing: Outgoing;
  rel: string;
  what: string;
  secrets: readonly string[];
  led: string | undefined;
};

export type Sent = { label: string; outcome: 'responded' | 'refused' | 'pending' };

type Named = { name: string; version: string; remotes: readonly Remote[] };

/**
 * The remotes of one call, kept among its values, and the requests it sent.
 *
 * A handler reads through a remote it imported, with no call at hand, so a call keeps its line
 * among its values. The line counts each send by its label and outcome, so a refusal after a
 * send says what the call left (the guide: responded, refused, or sent without a response).
 */
export class Line {
  readonly #tool: Named;
  readonly #around: Surroundings;
  /** The top fields of the command that runs, where a read of a public remote may stand. */
  readonly #fields: readonly string[];
  readonly #sent: Sent[] = [];

  constructor(tool: Named, around: Surroundings, fields: readonly string[]) {
    this.#tool = tool;
    this.#around = around;
    this.#fields = fields;
  }

  run<Returned>(work: () => Promise<Returned>) {
    return entered(this.#around.scope, Line, this, work);
  }

  /**
   * @param remote - the remote that sends
   * @param method - GET, or the method of a request
   * @param path - the parts of the path below the URL of the server
   * @param more - the query, and the body as JSON
   * @returns the request, ready to leave
   * @throws a refusal DECLARATION for a remote the tool does not list or that is public,
   * URL_NOT_ALLOWED and ENV_MISSING as addressOf and tokenOf say
   */
  target(
    remote: Remote,
    method: string,
    path: readonly (string | number)[],
    more: { query?: Query; body?: string },
  ): Target {
    const server = this.#formed(remote, false);
    const { env, network } = this.#around;
    const { url, rel } = addressOf(server, env, network, path, more.query ?? {}, this.#underKit());
    this.#kept(remote, server, url);
    // the variable must hold a token, as in a real call, and under the kit none of it leaves
    const given = tokenOf(server, env);
    const token =
      given === undefined || (env[MOCKS_ONLY_VARIABLE] ?? '') === '' ? given : KIT_TOKEN;
    const headers = {
      'user-agent': agentOf(this.#tool),
      accept: 'application/json',
      ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
      ...(more.body === undefined ? {} : { 'content-type': 'application/json' }),
    };
    const outgoing = {
      url,
      method,
      headers,
      body: more.body,
      timeout: server.timeout,
      limit: server.bytes,
      public: false,
    };
    // the token of the variable, and the one the request carried, which differs under the kit
    const secrets = [given, token].filter(secret => secret !== undefined);
    const what = `${method} ${rel} of ${server.label}`;
    return { remote, outgoing, rel, what, secrets, led: undefined };
  }

  /**
   * One hop of a read of a public remote: a request with no token, to the whole URL, which
   * a mock matches whole too.
   *
   * @param remote - the public remote that reads
   * @param address - the URL a field named, or one a redirect led to
   * @param timeout - the milliseconds left of the try, which all its hops share
   * @param at - the field that named the URL, where a refused URL stands
   * @param first - the URL of the first hop, for every hop a redirect led on to, else
   * undefined; required, so no later hop is built without it
   * @returns the request, ready to leave; its message names the first URL
   * @throws a refusal DECLARATION for a remote the tool does not list or that is no public one,
   * URL_NOT_ALLOWED as publicAddressOf says
   */
  hop(
    remote: Remote,
    address: string,
    timeout: number,
    at: string,
    first: string | undefined,
  ): Target {
    const server = this.#formed(remote, true);
    const from = first === undefined ? undefined : `GET ${first} of ${server.label}`;
    const url = publicAddressOf(address, this.#around.network, { at: [at], from });
    this.#kept(remote, server, url);
    const outgoing = {
      url,
      method: 'GET',
      headers: { 'user-agent': agentOf(this.#tool), accept: '*/*' },
      timeout,
      limit: server.bytes,
      public: true,
    };
    const what = from ?? `GET ${url} of ${server.label}`;
    return {
      remote,
      outgoing,
      rel: url,
      what,
      secrets: [],
      led: first === undefined ? undefined : url,
    };
  }

  /**
   * An allow-list: the top fields of the command that runs, checked once at the call, before
   * anything is read, so a read that would not fail refuses a wrong `at` too.
   *
   * @throws a bug refusal, DECLARATION, for any other name
   */
  standsAt(at: string) {
    if (this.#fields.includes(at)) return;
    throw bug(
      `a get of a public remote stands at the field ${at}, which is no field of the command`,
    );
  }

  /** @returns the text of a body, or undefined for bytes that are no UTF-8 */
  text(body: { bytes: Uint8Array } | { text: string }) {
    return 'text' in body ? body.text : this.#around.network.decode(body.bytes);
  }

  /** @returns the bytes of a body, a text of a mock as UTF-8 */
  bytes(body: { bytes: Uint8Array } | { text: string }) {
    return 'bytes' in body ? body.bytes : this.#around.network.encode(body.text);
  }

  /** @returns the URL a location leads to, read against the one it came from */
  leadsTo(location: string, from: string) {
    return this.#around.network.parse(location, from)?.href;
  }

  /** @returns the limits of the remote, which the tool lists */
  limits(remote: Remote) {
    const { timeout, bytes, redirects } = this.#listed(remote);
    return { timeout, bytes, redirects };
  }

  /**
   * Cold: each subscription sends anew, and an unsubscribe before the answer aborts the send of
   * the network. A remote with a mock of the test responds from it, in the process, and its body
   * counts against the limit of the request as the network counts it.
   */
  exchange(target: Target): Observable<Incoming | Unreached | NotPublic> {
    const mock = this.#mockOf(target.remote);
    if (mock === undefined) {
      return abortable(signal => this.#around.network.send(target.outgoing, signal));
    }
    return defer(async () => {
      const response = await mockResponse(mock, target.outgoing.method, target.rel);
      if ('tooLarge' in response.body || 'encoding' in response.body) return response;
      const large = this.bytes(response.body).length > target.outgoing.limit;
      return large ? { ...response, body: { tooLarge: true as const } } : response;
    });
  }

  /** A mock responds at once and starts no timer, so a test of a busy server waits for nothing. */
  pause(remote: Remote, ms: number) {
    return this.#mockOf(remote) === undefined ? timer(ms) : once(0);
  }

  /** @returns the send, which counts as without a response until its response comes */
  sending(label: string): Sent {
    const sent: Sent = { label: label.replace(UNSAFE_RUN, ' '), outcome: 'pending' };
    this.#sent.push(sent);
    return sent;
  }

  /**
   * The URL and the token of every remote, checked before a call writes a file, since adx cannot
   * know which one `apply` sends through.
   *
   * @throws as the first request to a remote of the tool would, before any is made
   */
  ready() {
    for (const remote of this.#tool.remotes) {
      const server = serverOf(remote);
      if (server !== undefined) {
        ready(server, this.#around.env, this.#around.network, this.#underKit());
      }
    }
  }

  /** @returns whether the call sent a request, which may have taken effect */
  sent() {
    return this.#sent.length > 0;
  }

  /** @returns one sentence per outcome of the sends of the call, for the state of its answer */
  state() {
    return OUTCOMES.flatMap(([outcome, words]) => {
      const labels = this.#sent.filter(sent => sent.outcome === outcome).map(sent => sent.label);
      return labels.length === 0 ? [] : [`${words}: ${labels.join(', ')}.`];
    });
  }

  // Each form is checked where it is used: a method called on a remote of the other form, such
  // as `web.get.call(api, …)`, sends nothing.
  #formed(remote: Remote, open: boolean) {
    const server = this.#listed(remote);
    if (server.public === open) return server;
    const asked = open ? 'a get of a public remote' : 'a request of a server remote';
    const is = server.public ? 'public' : 'a server remote';
    throw bug(`${asked} went to the remote ${server.name}, which is ${is}`);
  }

  #listed(remote: Remote) {
    const server = serverOf(remote);
    if (server !== undefined && this.#tool.remotes.includes(remote)) return server;
    const name = server?.name ?? 'that no remote() made';
    throw bug(`a request goes to the remote ${name}, and ${this.#tool.name} does not list it`);
  }

  // Under the test kit the request goes only to a mock; a message to the author names the key.
  #kept(remote: Remote, server: Server, url: string) {
    const { env, network } = this.#around;
    const origin = network.parse(url)?.origin ?? url;
    if (this.#leaves(remote, origin) === false) return;
    const token = env[MOCKS_ONLY_VARIABLE] ?? '';
    const mark = token === '' ? '' : kitMark(token);
    throw bug(
      `${noMockLead(server.name)}, and the test kit sends only to its mocks, not to ${origin}: add a mock of ${server.name} to the samples${mark}`,
    );
  }

  // The one check of the kit's network: in the process only a mock responds, and a program the
  // kit runs reaches only the origins of the mocks the kit serves; outside the kit, anything.
  // Any program can name the kit's variables, so an origin counts only in the form the kit
  // serves its mocks at, on the machine itself. Under the kit this check stands in for the hosts
  // a URL from a variable may name.
  #leaves(remote: Remote, origin: string) {
    const { mocks, env } = this.#around;
    if (mocks !== undefined) return this.#mockOf(remote) === undefined;
    if (this.#underKit() === false) return false;
    return kitOrigins(env).includes(origin) === false;
  }

  // The kit is a call with mocks, as run(), invoke() and conformance make it, where a mock
  // responds in the process, or a program whose ADX_MOCKS_ONLY holds the kit's token, which
  // reaches only the origins ADX_MOCK_ORIGINS names.
  #underKit() {
    return this.#around.mocks !== undefined || (this.#around.env[MOCKS_ONLY_VARIABLE] ?? '') !== '';
  }

  #mockOf(remote: Remote) {
    return this.#around.mocks?.find(
      (mock): mock is RemoteMock => 'remote' in mock && mock.remote === remote,
    );
  }
}

// The tool's name and version, in the product form RFC 9110 section 10.1.5 gives `user-agent`.
// The start checks refuse a name or a version outside its form; a call of the kit's invoke()
// skips them, so both are refused here too, where the header is built of them.
function agentOf({ name, version }: Named) {
  const wrong = [nameIssue('tool', name), nameIssue('version', version)].filter(
    issue => issue !== undefined,
  );
  const [first, ...more] = wrong;
  if (first !== undefined) throw refusedWith([first, ...more], UNKNOWN_STATE);
  return `${name}/${version}`;
}

/** @throws a bug refusal, DECLARATION, for a remote used while no call of its tool runs */
export function lineNow(): Line {
  const line = valueOf(Line);
  if (line instanceof Line) return line;
  throw bug('a remote was used while no call of its tool ran');
}

// A request may be made while a refusal after a send is answered, so the state is not known.
const bug = (message: string) => refusedWith([declaration.issue(message)], UNKNOWN_STATE);

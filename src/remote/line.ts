/**
 * The remotes of one call: its variables, its network or its fakes, and the requests it sent.
 *
 * Line, lineNow: the remotes of a call, and those of the call that runs now.
 *
 * A handler reads through a remote it imported, with no call at hand, so a call keeps its line
 * among its values. The line lets a request out only to a remote its tool lists, through the
 * fake a test gave for that remote, else through the network. It counts each send by its label
 * and outcome, so a refusal after a send says what the call left (the guide: answered, refused,
 * or sent without an answer). Before a call writes a file, ready() checks the address and the
 * token of every remote, since adx cannot know which one `apply` sends through.
 *
 * Under the test kit, a request reaches only a fake the kit started, so a test never sends to a
 * real server with a token of its samples; the machine itself is no exception, since a tunnel to
 * production lies there too (decision 86). The kit is a call with fakes, as run(), invoke() and
 * conformance make it, where a fake answers in the process, or a program whose ADX_FAKES_ONLY
 * holds the kit's token, which reaches only the origins ADX_FAKE_ORIGINS names. Under the kit
 * this check stands in for the hosts an address from a variable may name. Any caller can set
 * ADX_FAKES_ONLY, so under it a request carries KIT_TOKEN, never the token of the variable.
 *
 * @example return new Line(shell, around, fields).run(() => answeredIn(shell, call));
 */
import { UNSAFE_RUN } from '@honeyglass/utils/ts';
import { defer, of, timer } from 'rxjs';
import type { Observable } from 'rxjs';
import {
  declaration,
  entered,
  KIT_TOKEN,
  kitMark,
  noFakeLead,
  refusedWith,
  UNKNOWN_STATE,
  valueOf,
} from '../core/index.ts';
import type {
  Incoming,
  NotPublic,
  Outgoing,
  Remote,
  Surroundings,
  Unreached,
} from '../core/index.ts';
import { addressOf, publicAddressOf, ready, serverOf, tokenOf } from './address.ts';
import type { Server } from './address.ts';
import { fakeAnswer } from './fake.ts';
import { FAKE_ORIGINS, FAKES_ONLY, KIT_ORIGIN } from './limits.ts';

type Query = Readonly<Record<string, string | number | undefined>>;

/**
 * A request ready to leave: what the network sends, the path a fake matches, the tokens a
 * message of its failure strikes out, and the address a redirect led on to, which is the
 * server's text, so a message quotes it after its fixed parts (decision 100).
 */
export type Target = {
  remote: Remote;
  outgoing: Outgoing;
  rel: string;
  what: string;
  secrets: readonly string[];
  led: string | undefined;
};

type Sent = { label: string; outcome: 'answered' | 'refused' | 'unanswered' };

/** Each outcome with the words a state names it by, in the order the state lists them. */
const OUTCOMES: readonly [Sent['outcome'], string][] = [
  ['answered', 'Answered'],
  ['refused', 'Refused'],
  ['unanswered', 'Sent without an answer, may have taken effect'],
];

type Named = { name: string; version: string; remotes: readonly Remote[] };

export class Line {
  readonly #tool: Named;
  readonly #around: Surroundings;
  /** The `user-agent` header of every request. */
  readonly #agent: string;
  /** The top fields of the command that runs, where a read of a public remote may stand. */
  readonly #fields: readonly string[];
  readonly #sent: Sent[] = [];

  constructor(tool: Named, around: Surroundings, fields: readonly string[]) {
    this.#tool = tool;
    this.#around = around;
    this.#agent = agentOf(tool);
    this.#fields = fields;
  }

  run<T>(work: () => Promise<T>) {
    return entered(this.#around.scope, Line, this, work);
  }

  /**
   * @param remote - the remote that sends
   * @param method - GET, or the method of a request
   * @param path - the parts of the path below the address of the server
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
    const token = given === undefined || (env[FAKES_ONLY] ?? '') === '' ? given : KIT_TOKEN;
    const headers = {
      'user-agent': this.#agent,
      accept: 'application/json',
      ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
      ...(more.body === undefined ? {} : { 'content-type': 'application/json' }),
    };
    const outgoing = {
      url,
      method,
      headers,
      body: more.body,
      timeout: server.seconds * 1_000,
      limit: server.bytes,
      public: false,
    };
    // the token of the variable, and the one the request carried, which differs under the kit
    const secrets = [given, token].filter(secret => secret !== undefined);
    const what = `${method} ${rel} of ${server.as}`;
    return { remote, outgoing, rel, what, secrets, led: undefined };
  }

  /**
   * One hop of a read of a public remote: a request with no token, to the whole address, which
   * a fake matches whole too.
   *
   * @param remote - the public remote that reads
   * @param address - the address a field named, or one a redirect led to
   * @param timeout - the milliseconds left of the try, which all its hops share
   * @param at - the field that named the address, where a refused address stands
   * @param first - the address of the first hop, for every hop a redirect led on to, else
   * undefined; required, so no later hop is built without it
   * @returns the request, ready to leave; its message names the first address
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
    const from = first === undefined ? undefined : `GET ${first} of ${server.as}`;
    const url = publicAddressOf(address, this.#around.network, { at, from });
    this.#kept(remote, server, url);
    const outgoing = {
      url,
      method: 'GET',
      headers: { 'user-agent': this.#agent, accept: '*/*' },
      timeout,
      limit: server.bytes,
      public: true,
    };
    const what = from ?? `GET ${url} of ${server.as}`;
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
   * An allow-list (decision 93): the top fields of the command that runs, checked once at the
   * call, before anything is read, so a read that would not fail refuses a wrong `at` too.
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

  /** @returns the bytes of a body, a text of a fake as UTF-8 */
  bytes(body: { bytes: Uint8Array } | { text: string }) {
    return 'bytes' in body ? body.bytes : this.#around.network.encode(body.text);
  }

  /** @returns the address a location leads to, read against the one it came from */
  leadsTo(location: string, from: string) {
    return this.#around.network.parse(location, from)?.href;
  }

  /** @returns the limits of the remote, which the tool lists */
  limits(remote: Remote) {
    const { seconds, bytes, redirects } = this.#listed(remote);
    return { seconds, bytes, redirects };
  }

  /**
   * Cold, as the network: a remote with a fake of the test answers from it, in the process, and
   * its body counts against the limit of the request as the network counts it.
   */
  exchange(target: Target): Observable<Incoming | Unreached | NotPublic> {
    const fake = this.#fakeOf(target.remote);
    if (fake === undefined) return this.#around.network.send(target.outgoing);
    return defer(async () => {
      const answer = await fakeAnswer(fake, target.outgoing.method, target.rel);
      if ('tooLarge' in answer.body || 'encoding' in answer.body) return answer;
      const large = this.bytes(answer.body).length > target.outgoing.limit;
      return large ? { ...answer, body: { tooLarge: true as const } } : answer;
    });
  }

  /** A fake answers at once and starts no timer, so a test of a busy server waits for nothing. */
  pause(remote: Remote, ms: number) {
    return this.#fakeOf(remote) === undefined ? timer(ms) : of(0);
  }

  /** @returns the send, which counts as without an answer until its answer comes */
  sending(label: string): Sent {
    const sent: Sent = { label: label.replace(UNSAFE_RUN, ' '), outcome: 'unanswered' };
    this.#sent.push(sent);
    return sent;
  }

  /** @throws as the first request to a remote of the tool would, before any is made */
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

  /** @returns one sentence per outcome of the sends of the call, for the state of a refusal */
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

  // Under the test kit the request goes only to a fake; a message to the author names the key.
  #kept(remote: Remote, server: Server, url: string) {
    const { env, network } = this.#around;
    const origin = network.parse(url)?.origin ?? url;
    if (this.#leaves(remote, origin) === false) return;
    const token = env[FAKES_ONLY] ?? '';
    const mark = token === '' ? '' : kitMark(token);
    throw bug(
      `${noFakeLead(server.name)}, and the test kit sends only to its fakes, not to ${origin}: add a fake of ${server.name} to the samples${mark}`,
    );
  }

  // The one check of the kit's network: in the process only a fake answers, and a program the
  // kit runs reaches only the origins of the fakes the kit serves; outside the kit, anything.
  // Any program can name the kit's variables, so an origin counts only in the form the kit
  // serves its fakes at, on the machine itself.
  #leaves(remote: Remote, origin: string) {
    const { fakes, env } = this.#around;
    if (fakes !== undefined) return this.#fakeOf(remote) === undefined;
    if (this.#underKit() === false) return false;
    const origins = (env[FAKE_ORIGINS] ?? '').split(',').filter(served => KIT_ORIGIN.test(served));
    return origins.includes(origin) === false;
  }

  #underKit() {
    return this.#around.fakes !== undefined || (this.#around.env[FAKES_ONLY] ?? '') !== '';
  }

  #fakeOf(remote: Remote) {
    return this.#around.fakes?.find(fake => fake.remote === remote);
  }
}

/**
 * A product token of RFC 9110 section 5.6.2, the form section 10.1.5 gives `user-agent`: a
 * property, since a header that holds anything else breaks the request or reads as another.
 */
const PRODUCT_TOKEN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;

// The tool's name and version, as `tool()` declares them. The start checks refuse a name outside
// its form (decision 90), which allows only signs of a token; a version that is no token is left
// out, not cut, so the header stays true.
const agentOf = ({ name, version }: Named) =>
  PRODUCT_TOKEN.test(version) ? `${name}/${version}` : name;

/** @throws a bug refusal, DECLARATION, for a remote used while no call of its tool runs */
export function lineNow(): Line {
  const line = valueOf(Line);
  if (line instanceof Line) return line;
  throw bug('a remote was used while no call of its tool ran');
}

// A request may be made while a refusal after a send is answered, so the state is not known.
const bug = (message: string) => refusedWith([declaration.issue(message)], UNKNOWN_STATE);

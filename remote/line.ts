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

export class Line {
  readonly #tool: Named;
  readonly #around: Surroundings;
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
    const secrets = [given, token].filter(secret => secret !== undefined);
    const what = `${method} ${rel} of ${server.label}`;
    return { remote, outgoing, rel, what, secrets, led: undefined };
  }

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

  standsAt(at: string) {
    if (this.#fields.includes(at)) return;
    throw bug(
      `a get of a public remote stands at the field ${at}, which is no field of the command`,
    );
  }

  text(body: { bytes: Uint8Array } | { text: string }) {
    return 'text' in body ? body.text : this.#around.network.decode(body.bytes);
  }

  bytes(body: { bytes: Uint8Array } | { text: string }) {
    return 'bytes' in body ? body.bytes : this.#around.network.encode(body.text);
  }

  leadsTo(location: string, from: string) {
    return this.#around.network.parse(location, from)?.href;
  }

  limits(remote: Remote) {
    const { timeout, bytes, redirects } = this.#listed(remote);
    return { timeout, bytes, redirects };
  }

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

  pause(remote: Remote, ms: number) {
    return this.#mockOf(remote) === undefined ? timer(ms) : once(0);
  }

  sending(label: string): Sent {
    const sent: Sent = { label: label.replace(UNSAFE_RUN, ' '), outcome: 'pending' };
    this.#sent.push(sent);
    return sent;
  }

  ready() {
    for (const remote of this.#tool.remotes) {
      const server = serverOf(remote);
      if (server !== undefined) {
        ready(server, this.#around.env, this.#around.network, this.#underKit());
      }
    }
  }

  sent() {
    return this.#sent.length > 0;
  }

  state() {
    return OUTCOMES.flatMap(([outcome, words]) => {
      const labels = this.#sent.filter(sent => sent.outcome === outcome).map(sent => sent.label);
      return labels.length === 0 ? [] : [`${words}: ${labels.join(', ')}.`];
    });
  }

  // Checked at the request too: a method called on a remote of the other form, such as
  // `web.get.call(api, …)`, sends nothing.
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

  #leaves(remote: Remote, origin: string) {
    const { mocks, env } = this.#around;
    if (mocks !== undefined) return this.#mockOf(remote) === undefined;
    if (this.#underKit() === false) return false;
    return kitOrigins(env).includes(origin) === false;
  }

  #underKit() {
    return this.#around.mocks !== undefined || (this.#around.env[MOCKS_ONLY_VARIABLE] ?? '') !== '';
  }

  #mockOf(remote: Remote) {
    return this.#around.mocks?.find(
      (mock): mock is RemoteMock => 'remote' in mock && mock.remote === remote,
    );
  }
}

// The start checks both too, but the test kit's invoke runs no start check.
function agentOf({ name, version }: Named) {
  const wrong = [nameIssue('tool', name), nameIssue('version', version)].filter(
    issue => issue !== undefined,
  );
  const [first, ...more] = wrong;
  if (first !== undefined) throw refusedWith([first, ...more], UNKNOWN_STATE);
  return `${name}/${version}`;
}

export function lineNow(): Line {
  const line = valueOf(Line);
  if (line instanceof Line) return line;
  throw bug('a remote was used while no call of its tool ran');
}

const bug = (message: string) => refusedWith([declaration.issue(message)], UNKNOWN_STATE);

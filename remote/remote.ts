/**
 * A remote: one server a tool talks to in JSON over HTTP, or the open web it reads from.
 *
 * remote: the remote under its name, at a URL with a token if it needs one, or public.
 *
 * Nothing is checked when a remote is made: a tool makes it when its files load, and each call
 * checks the URL and the token it reads. `get` reads at once; post, put, patch and delete
 * only build a request, which act.send in `apply` sends, so a dry run cannot send it. A public
 * remote has `get` alone, which reads a URL a field of the call named. A remote has the
 * members its declaration names; what it is stands beside it, in address.ts.
 *
 * @example export const api = remote('tracker', { label: 'the tracker', url: envUrl('TRACKER_URL', fallback), auth });
 */
import type { Auth, Checked, Remote, Request, Schema } from '#core';
import { made } from './address.ts';
import type { Given } from './address.ts';
import { fetched, read, request } from './exchange.ts';

type Path = readonly (string | number)[];
type Query = Record<string, string | number | undefined>;
type On = { readonly [status: number]: unknown };
type Limits = { timeout?: number; bytes?: number };
// Each form refuses the other's keys, from an object that is no literal too, where TypeScript
// checks no excess key; the same pattern as UseGiven of core/command.ts.
type AtServer = {
  label: string;
  url: string;
  auth?: Auth;
  public?: never;
  redirects?: never;
} & Limits;
type Open = { label: string; public: true; redirects?: number; url?: never; auth?: never } & Limits;

export function remote(name: string, spec: AtServer): Remote<false>;
export function remote(name: string, spec: Open): Remote<true>;
export function remote(name: string, spec: AtServer | Open): Remote<false> | Remote<true> {
  const given: Given = spec;
  const server = given.public === true ? new Web() : new Server();
  made(server, name, given);
  return server;
}

class Server implements Remote<false> {
  get<ResponseSchema extends Schema, const Statuses extends On = {}>(
    path: Path,
    schema: ResponseSchema,
    options: { query?: Query; on?: Statuses } = {},
  ): Promise<Checked<ResponseSchema> | Statuses[keyof Statuses]> {
    return read(this, path, schema, options);
  }

  post(path: Path, body: unknown): Request {
    return request('POST', { remote: this, path, body });
  }

  put(path: Path, body: unknown): Request {
    return request('PUT', { remote: this, path, body });
  }

  patch(path: Path, body: unknown): Request {
    return request('PATCH', { remote: this, path, body });
  }

  delete(path: Path): Request {
    return request('DELETE', { remote: this, path, body: undefined });
  }
}

// The four sends are `unknown` on its type, so no call of one compiles, and none exists to run.
class Web implements Remote<true> {
  declare readonly post: unknown;
  declare readonly put: unknown;
  declare readonly patch: unknown;
  declare readonly delete: unknown;

  get(url: string, responseType: 'bytes', options: { at: string }): Promise<Uint8Array>;
  get(url: string, responseType: 'text', options: { at: string }): Promise<string>;
  get(url: string, responseType: 'bytes' | 'text', options: { at: string }) {
    return fetched(this, url, responseType, options);
  }
}

import type { Auth, Checked, Remote, Request, Schema } from '#core';
import { made } from './address.ts';
import type { Given } from './address.ts';
import { fetched, read, request } from './exchange.ts';

type Path = readonly (string | number)[];
type Query = Record<string, string | number | undefined>;
type On = { readonly [status: number]: unknown };
type Limits = { timeout?: number; bytes?: number };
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

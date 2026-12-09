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
import type { Auth, Remote } from '#core';
type Limits = {
    timeout?: number;
    bytes?: number;
};
type AtServer = {
    label: string;
    url: string;
    auth?: Auth;
    public?: never;
    redirects?: never;
} & Limits;
type Open = {
    label: string;
    public: true;
    redirects?: number;
    url?: never;
    auth?: never;
} & Limits;
export declare function remote(name: string, spec: AtServer): Remote<false>;
export declare function remote(name: string, spec: Open): Remote<true>;
export {};

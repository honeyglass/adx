/**
 * What must and must not compile with the built remotes, of the open web and of a server.
 *
 * The typecheck reads this file, and nothing runs it. A public remote only reads, so every case
 * where one could send, or could pass for a server remote, must fail to compile.
 *
 * @example pnpm run typecheck
 */
import { z } from 'zod';
import { bearer, remote } from '@honeyglass/adx';
import type { Remote, Request } from '@honeyglass/adx';

const web = remote('web', { as: 'the web', public: true, redirects: 3, bytes: 10_000_000 });
const tracker = remote('tracker', { as: 'the tracker', url: 'https://tracker.example.com' });

// A public remote reads the whole address a field of the call named.
void web.get('https://tickets.example.com/1', 'text', { at: 'source' });

// @ts-expect-error a public remote sends nothing: post, put, patch and delete are unknown
web.post(['tickets'], {});
// @ts-expect-error the read of an address names the field that named it
void web.get('https://tickets.example.com/1', 'bytes');
// @ts-expect-error a public remote takes no token
remote('web', { as: 'the web', public: true, auth: bearer('WEB_TOKEN') });
// @ts-expect-error a public remote takes no address of its own
remote('web', { as: 'the web', public: true, url: 'https://tickets.example.com' });
// @ts-expect-error only a public remote follows redirects
remote('tracker', { as: 'the tracker', url: 'https://tracker.example.com', redirects: 2 });
// @ts-expect-error every remote has as, the words a message names it by
remote('tracker', { url: 'https://tracker.example.com' });

// `Remote` alone, as a tool lists its remotes, is either form, so nothing can be called on it,
// and it passes for neither form.
const either: Remote = web;
// @ts-expect-error a send of either form may be no send
either.post(['tickets'], {});
// @ts-expect-error the read of either form takes neither arguments
void either.get(['tickets'], z.unknown());
// @ts-expect-error the public remote does not pass for a server through Remote
const server: Remote<false> = either;
// @ts-expect-error a server remote does not pass for a public one through Remote
const open: Remote<true> = tracker as Remote;
void [server, open];

// Where the two forms meet, in a union or as a function handed on, a public send stays unknown.
declare const flag: boolean;
// @ts-expect-error a ternary of the two forms has no send
(flag ? web : tracker).post(['tickets'], {});
// @ts-expect-error nor has an array of them
for (const each of [web, tracker]) each.delete(['tickets']);
// @ts-expect-error a public send is no function
const send: (path: readonly string[], body: unknown) => Request = web.post;
const sends = [tracker.post, web.post];
// @ts-expect-error a list of sends of both forms holds one that is no function
sends[1]?.(['tickets'], {});
function patched<R extends Remote<true> | Remote<false>>(either: R) {
  // @ts-expect-error a remote bound by both forms has no send
  return either.patch(['tickets'], {});
}
const handed = <F extends (...args: never[]) => unknown>(f: F) => f;
// @ts-expect-error a public send passes for no function a helper takes
handed(web.post);
// @ts-expect-error nor for one Reflect.apply calls
Reflect.apply(web.post, web, [['tickets'], {}]);
// @ts-expect-error a read of both forms takes the arguments of neither
void (flag ? web : tracker).get(['tickets'], z.unknown());
// @ts-expect-error nor an address
void (flag ? web : tracker).get('https://tickets.example.com/1', 'text', { at: 'source' });
void [send, patched];

// The keys of the other form are refused from an object that is no literal too, which TypeScript
// checks for no excess key.
const both = { as: 'the web', url: 'https://tickets.example.com', public: true as const };
// @ts-expect-error an address and public together are neither form, so nothing is sent through it
remote('tickets', both).post(['tickets'], {});
const tokened = { as: 'the web', public: true as const, auth: bearer('WEB_TOKEN') };
// @ts-expect-error a public remote takes no token, from a variable too
remote('web', tokened);
const redirected = { as: 'the tracker', url: 'https://tracker.example.com', redirects: 3 };
// @ts-expect-error only a public remote follows redirects, from a variable too
remote('tracker', redirected);

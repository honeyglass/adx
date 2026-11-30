// What must not compile of the public remote in sources.ts. The typecheck reads it, nothing runs it.
import { z } from 'zod';
import { bearer, remote } from '@honeyglass/adx';
import type { Remote } from '@honeyglass/adx';
import { web } from './sources.ts';

// @ts-expect-error a public remote sends nothing: post, put, patch and delete are never
web.post(['jobs'], {});
// @ts-expect-error the read of an address names the field that named it
void web.get('https://jobs.example.com/1', 'bytes');
// @ts-expect-error a public remote takes no token
remote('web', { as: 'the web', public: true, auth: bearer('WEB_TOKEN') });
// @ts-expect-error a public remote takes no address of its own
remote('web', { as: 'the web', public: true, url: 'https://jobs.example.com' });
// @ts-expect-error only a public remote follows redirects
remote('tracker', { as: 'the tracker', url: 'https://tracker.example.com', redirects: 2 });
// @ts-expect-error every remote has as, the words a message names it by
remote('tracker', { url: 'https://tracker.example.com' });

// `Remote` alone, as a tool lists its remotes, is either form, so nothing can be called on it,
// and it passes for neither form.
const tracker = remote('tracker', { as: 'the tracker', url: 'https://tracker.example.com' });
const either: Remote = web;
// @ts-expect-error a send of either form may be no send
either.post(['jobs'], {});
// @ts-expect-error the read of either form takes neither arguments
void either.get(['jobs'], z.unknown());
// @ts-expect-error the public remote does not pass for a server through Remote
const server: Remote<false> = either;
// @ts-expect-error a server remote does not pass for a public one through Remote
const open: Remote<true> = tracker as Remote;
void [server, open];

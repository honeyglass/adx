// What must not compile in notes.ts. The typecheck reads this file, and nothing runs it.
import { z } from '@honeyglass/adx/zod';
import { bearer, cwd, envDir, inFile, dir, outFile, remote, root } from '@honeyglass/adx';
import type { Remote, Request } from '@honeyglass/adx';

const here = root('here', cwd, { description: 'holds the files from here', readOnly: true });
const files = root('files', envDir('NOTES_FILES', '~'), {
  description: 'holds files',
  readOnly: true,
});

// ---- what compiles ----
inFile([here, files], { label: 'file' });
dir([here, files], { label: 'directory' });
inFile(files, { label: 'file' });

// ---- what must NOT compile ----
// @ts-expect-error a list of roots holds one root at least
inFile([], { label: 'file' });
// @ts-expect-error nor for a directory
dir([], { label: 'directory' });
// @ts-expect-error a file to write lies in one root
outFile([here, files], { label: 'note' });
// @ts-expect-error a list holds roots only
inFile([here, 'files'], { label: 'file' });

// ---- the public remote of clip: it only reads, and passes for no server remote ----

const web = remote('web', { label: 'the web', public: true, redirects: 3 });
const tracker = remote('tracker', { label: 'the tracker', url: 'https://tracker.example.com' });

// A public remote reads the whole URL a field of the call named.
void web.get('https://jobs.example.com/1', 'text', { at: 'url' });

// @ts-expect-error a public remote sends nothing: post, put, patch and delete are unknown
web.post(['notes'], {});
// @ts-expect-error the read of a URL names the field that named it
void web.get('https://jobs.example.com/1', 'bytes');
// @ts-expect-error a public remote takes no token
remote('web', { label: 'the web', public: true, auth: bearer('WEB_TOKEN') });
// @ts-expect-error a public remote takes no URL of its own
remote('web', { label: 'the web', public: true, url: 'https://jobs.example.com' });
// @ts-expect-error only a public remote follows redirects
remote('tracker', { label: 'the tracker', url: 'https://tracker.example.com', redirects: 2 });
// @ts-expect-error every remote has label, the words a message names it by
remote('tracker', { url: 'https://tracker.example.com' });

// `Remote` alone, as a tool lists its remotes, is either form, so nothing can be called on it,
// and it passes for neither form.
const either: Remote = web;
// @ts-expect-error a send of either form may be no send
either.post(['notes'], {});
// @ts-expect-error the read of either form takes neither arguments
void either.get(['notes'], z.unknown());
// @ts-expect-error the public remote does not pass for a server through Remote
const server: Remote<false> = either;
// @ts-expect-error a server remote does not pass for a public one through Remote
const open: Remote<true> = tracker as Remote;
void [server, open];

// Where the two forms meet, in a union or as a function handed on, a public send stays unknown.
declare const flag: boolean;
// @ts-expect-error a ternary of the two forms has no send
(flag ? web : tracker).post(['notes'], {});
// @ts-expect-error nor has an array of them
for (const each of [web, tracker]) each.delete(['notes']);
// @ts-expect-error a public send is no function
const send: (path: readonly string[], body: unknown) => Request = web.post;
const sends = [tracker.post, web.post];
// @ts-expect-error a list of sends of both forms holds one that is no function
sends[1]?.(['notes'], {});
function patched<Value extends Remote<true> | Remote<false>>(either: Value) {
  // @ts-expect-error a remote bound by both forms has no send
  return either.patch(['notes'], {});
}
const handed = <Value extends (...args: never[]) => unknown>(f: Value) => f;
// @ts-expect-error a public send passes for no function a helper takes
handed(web.post);
// @ts-expect-error nor for one Reflect.apply calls
Reflect.apply(web.post, web, [['notes'], {}]);
// @ts-expect-error a read of both forms takes the arguments of neither
void (flag ? web : tracker).get(['notes'], z.unknown());
// @ts-expect-error nor a URL
void (flag ? web : tracker).get('https://jobs.example.com/1', 'text', { at: 'url' });
void [send, patched];

// The keys of the other form are refused from an object that is no literal too, which TypeScript
// checks for no excess key.
const both = { label: 'the web', url: 'https://jobs.example.com', public: true as const };
// @ts-expect-error a URL and public together are neither form, so nothing is sent through it
remote('notes', both).post(['notes'], {});
const tokened = { label: 'the web', public: true as const, auth: bearer('WEB_TOKEN') };
// @ts-expect-error a public remote takes no token, from a variable too
remote('web', tokened);
const redirected = { label: 'the tracker', url: 'https://tracker.example.com', redirects: 3 };
// @ts-expect-error only a public remote follows redirects, from a variable too
remote('tracker', redirected);

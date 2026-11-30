// What must not compile of the public remote in sources.ts. The typecheck reads it, nothing runs it.
import { bearer, remote } from '@honeyglass/adx';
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

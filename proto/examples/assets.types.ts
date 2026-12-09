// What must not compile in assets.ts. The typecheck reads this file, and nothing runs it.
import { root } from '@honeyglass/adx';

// ---- what must NOT compile ----
// @ts-expect-error a root at a fixed path only reads, so it takes readOnly: true
root('assets', '/opt/notes/assets', { description: 'holds the templates the tool ships' });
// @ts-expect-error nor readOnly: false
root('assets', '/opt/notes/assets', { description: 'x', readOnly: false });
// @ts-expect-error nor does one at a file URL take a write
root('assets', new URL('../assets', import.meta.url), { description: 'x' });

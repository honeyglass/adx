// Guide, "Testing your tool": the seed names the roots of the tool, and no other.
import { run } from '@honeyglass/adx/test';
import { hello } from '../hello2.ts';

await run(hello, ['friends'], { seed: { home: 'tests/seed' } });
// @ts-expect-error hello has no root hoem
await run(hello, ['friends'], { seed: { hoem: 'tests/seed' } });
// @ts-expect-error the seed is one directory per root, never one directory for all
await run(hello, ['friends'], { seed: 'tests/seed' });

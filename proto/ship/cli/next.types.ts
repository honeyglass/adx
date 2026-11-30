// What must not compile in next.ts. The typecheck reads this file, and nothing runs it.
import { after } from '@honeyglass/adx';
import { create } from '../releases/create.ts';
import { promote } from '../releases/promote.ts';
import { rollback } from '../releases/rollback.ts';

// @ts-expect-error create takes no env, so the function does not fit every command
after([promote, create], (_, { env }) => [rollback.step({ env })]);

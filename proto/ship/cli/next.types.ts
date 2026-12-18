// What must not compile in next.ts. The typecheck reads this file, and nothing runs it.
import { after } from '@honeyglass/adx';
import { frozen } from '../core/issues.ts';
import { envs } from '../env/list.ts';
import { set } from '../env/vars/set.ts';
import { create } from '../releases/create.ts';
import { promote } from '../releases/promote.ts';
import { rollback } from '../releases/rollback.ts';

// @ts-expect-error create takes no env, so the function does not fit every command
after([promote, create], (_, { env }) => [rollback.step({ env })]);
// @ts-expect-error a code gives its function no result and no input
after(frozen, (_, { env }) => [promote.step({ env })]);
// @ts-expect-error a list mixes no code with a command
after([frozen, set], () => [envs.step()]);

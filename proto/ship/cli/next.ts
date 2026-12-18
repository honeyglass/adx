// The steps that lead from one feature into another. A feature imports no other feature, so its
// own `next`, and the `next` of an issue it raises, cannot name them: they stand here, where the
// features meet.
import { after } from '@honeyglass/adx';
import { frozen } from '../core/issues.ts';
import { envs } from '../env/list.ts';
import { set } from '../env/vars/set.ts';
import { promote } from '../releases/promote.ts';
import { rollback } from '../releases/rollback.ts';

export const next = [
  // releases/ to env/: after a promotion or a rollback, the environments show what is live where
  after([promote, rollback], () => [envs.step()]),
  // env/ to releases/: a changed variable takes effect with the next promotion
  after(set, (_, { env }) => [promote.step({ env })]),
  // core/ to env/: the list of environments shows which are frozen
  after(frozen, () => [envs.step()]),
];

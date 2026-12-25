import type { Sources } from '#core';
import { accepts } from './accepts.ts';
import { listed } from './listed.ts';
import { listStepAt } from './liststep.ts';
import { outside } from './outside.ts';

export { existing } from './existing.ts';
export { requires } from './requires.ts';
export { detailOf, keyOf, refOf } from './ref.ts';

export const sources: Sources = { listed, outside, accepts, listStep: listStepAt };

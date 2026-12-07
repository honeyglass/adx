/**
 * The values of a field: where they come from, the option that lists them, and the values a call
 * may give.
 *
 * requires, existing, keyOf, detailOf: what a source answers, and the three sources adx makes.
 * refOf: the list and role a keyOf() or detailOf() names.
 * sources: the port a command asks its sources through, which the tool hands each command.
 *
 * @example placeAll(spec.commands, { name, through, sources });
 */
import type { Sources } from '../core/index.ts';
import { accepts } from './accepts.ts';
import { listed } from './listed.ts';
import { listStepAt } from './liststep.ts';
import { outside } from './outside.ts';

export { existing } from './existing.ts';
export { requires } from './requires.ts';
export { detailOf, keyOf, refOf } from './ref.ts';

export const sources: Sources = { listed, outside, accepts, listStep: listStepAt };

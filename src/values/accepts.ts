/**
 * The values a step of a refusal carries that the sources of its command would take together,
 * as one call of that command (decisions 79 and 101).
 *
 * accepts: the carried values that fit, each one only when its source can check it and takes it
 * beside the others.
 *
 * A value stays out of the step when adx cannot check it: a source that needs another field
 * first, a source that refuses, and a key of a list, whose keys adx does not read. It also stays
 * out when it does not fit the values taken before it, in the order of the command's fields: it
 * moves another value out of its list, or the source of the field the step lists refuses the
 * call with it. A value that waits for another field is asked again once that field is taken.
 *
 * @example const taken = await accepts(command, carried, beside, 'block');
 */
import { $try, RefusalError } from '@honeyglass/utils/ts';
import type { Known, Sourced } from '../core/index.ts';
import { asked } from './ask.ts';
import { isListed, judged } from './outside.ts';

/**
 * @param command - the command the step names
 * @param carried - the values of the refused call for the carried fields, each past its schema
 * @param beside - the other fields the real call would hold, as given and checked
 * @param listed - the field the step lists, if any
 * @returns the carried values, as given, that a real call of the command would take together
 */
export async function accepts(
  command: Sourced,
  carried: Known,
  beside: Known,
  listed: string | undefined,
) {
  const taken: Record<string, unknown> = {};
  const open = new Set(Object.keys(carried.given));
  let call = beside;
  let progress = true;
  while (open.size > 0 && progress) {
    progress = false;
    for (const field of [...open]) {
      const together = withField(call, carried, field);
      if ((await fits(command, field, call, together, listed)) === false) continue;
      taken[field] = carried.given[field];
      open.delete(field);
      call = together;
      progress = true;
    }
  }
  return taken;
}

const withField = (call: Known, carried: Known, field: string): Known => ({
  given: { ...call.given, [field]: carried.given[field] },
  checked: Object.hasOwn(carried.checked, field)
    ? { ...call.checked, [field]: carried.checked[field] }
    : call.checked,
});

/**
 * A refusal of a source, such as a busy server, is an answer adx cannot check by: the value stays
 * out, and the refusal being answered stands. Any other error, and a refusal of kind bug, is a bug
 * of the tool and flies on (decision 76).
 *
 * @returns whether the call takes the value of the field beside the values before it
 */
async function fits(
  command: Sourced,
  field: string,
  call: Known,
  together: Known,
  listed: string | undefined,
) {
  const { data, error } = await $try(async () => {
    const before = await judged(command, call);
    const value = together.given[field];
    if ((await takes(command, field, value, before.accepted)) === false) return false;
    const after = await judged(command, together);
    const kept = Object.keys(before.accepted).every(name => Object.hasOwn(after.accepted, name));
    if (kept === false) return false;
    if (listed !== undefined) await asked(listed, command.sourceOf(listed), after.accepted);
    return true;
  });
  if (error instanceof RefusalError && error.kind !== 'bug') return false;
  if (error !== null) throw error;
  return data;
}

// The fields beside it reach the source only once they stand in their own lists.
async function takes(
  command: Sourced,
  field: string,
  value: unknown,
  accepted: Readonly<Record<string, unknown>>,
) {
  const answer = await asked(field, command.sourceOf(field), accepted);
  switch (answer.kind) {
    case 'choices':
      return Array.isArray(value)
        ? value.every(item => isListed(item, answer.choices))
        : isListed(value, answer.choices);
    case 'taken':
      return (
        isListed(
          value,
          answer.names.map(name => ({ value: name })),
        ) === false
      );
    case 'none':
      return true;
    default:
      return false;
  }
}

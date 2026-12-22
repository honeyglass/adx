/**
 * The values a step carries, after a success or in a refusal, that the sources of its command
 * would take together, as one call of that command.
 *
 * accepts: the carried values that fit, one of a field with a source only when that source can
 * check it and takes it beside the others.
 *
 * A value stays out of the step when adx cannot check it: a source that needs another field
 * first, a source that refuses, and a key of a list, whose keys adx does not read; and, while a
 * refusal is answered, any source in `values` once a request of the call was held back. After a
 * success such a hold by itself keeps no value out. A value also stays out when it does not fit the
 * values taken before it, in the order of the command's fields. A value that waits for another
 * field is asked again once that field is taken, so it is checked beside every value taken by then,
 * also one that comes after it in the order of the fields.
 *
 * @example const taken = await accepts(command, carried, beside, 'block');
 */
import { $try, RefusalError } from '@honeyglass/utils/ts';
import { isHeld } from '#core';
import type { Known, Sourced } from '#core';
import { asked } from './ask.ts';
import type { Asker } from './ask.ts';
import { isListed, judged, needsRefused } from './outside.ts';

/**
 * @param command - the command the step names
 * @param carried - the values of the call for the fields the step carries, each past its schema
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
  const seen = new Map<string, readonly string[]>();
  let call = beside;
  let progress = true;
  while (open.size > 0 && progress) {
    progress = false;
    for (const field of [...open]) {
      const together = withField(call, carried, field);
      const { refused, accepted } = await checkedWith(command, field, call, together, listed);
      // A refusal seen in an earlier round stands until its field is accepted with the value: after
      // a hold that field is unknown, which takes nothing back.
      const standing = (seen.get(field) ?? []).filter(name => accepted.includes(name) === false);
      if (refused.length + standing.length > 0) {
        seen.set(field, [...refused, ...standing]);
        continue;
      }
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
 * A value stays when its own source takes it, and no field the call takes without it, nor its own,
 * is refused with it. The field the step lists follows the same rule.
 *
 * A field is refused with the value when its list no longer holds what the call gives it, or when
 * its source refuses by itself or needs another field first. One the call refuses already without
 * the value says nothing. Neither does an unknown one, whose source was held back or needs only
 * unknown fields first: the hold may have begun between the two checks.
 *
 * @returns the fields refused with the value beside the values before it, and those that take it,
 * its own field among them once its source does
 */
async function checkedWith(
  command: Sourced,
  field: string,
  call: Known,
  together: Known,
  listed: string | undefined,
) {
  const before = await judged(command, call, ask);
  if ((await takes(command, field, together.given[field], before.accepted)) === false)
    return { refused: [field], accepted: [] };
  const after = await judged(command, together, ask);
  // The field itself too: a call asks the sources in the order of the fields, so its own source may
  // refuse there what it takes once every other field is known.
  const refused = [...Object.keys(before.accepted), field]
    .filter(name => Object.hasOwn(together.checked, name))
    .filter(name => Object.hasOwn(after.accepted, name) === false)
    .filter(name => after.unknown.has(name) === false);
  const accepted = [...Object.keys(after.accepted), field];
  if (listed === undefined) return { refused, accepted };
  if ((await refuses(command, listed, before)) !== false) return { refused, accepted };
  switch (await refuses(command, listed, after)) {
    case true:
      return { refused: [...refused, listed], accepted };
    case false:
      return { refused, accepted: [...accepted, listed] };
    default:
      return { refused, accepted };
  }
}

// Whether the listing of the field is refused beside the judged fields; undefined when unknown.
async function refuses(
  command: Sourced,
  listed: string,
  { accepted, unknown }: Awaited<ReturnType<typeof judged>>,
) {
  const answer = await ask(command, listed, accepted);
  switch (answer.kind) {
    case 'held':
      return undefined;
    case 'refused':
      return true;
    case 'requires':
      return needsRefused(answer.fields, unknown) ? true : undefined;
    default:
      return false;
  }
}

/**
 * A refusal of a source, such as a busy server, is an answer here, so the answer being written
 * stands; a request held back is told from it, since it says nothing about the call. Any other
 * error, and a refusal of kind bug, is a bug of the tool and flies on. The kinds that refuse are
 * listed, so a new kind fails the type check here.
 */
const ask: Asker = async (...question) => {
  const { data, error } = await $try(() => asked(...question));
  if (error === null) return data;
  if (isHeld(error)) return { kind: 'held' };
  if (error instanceof RefusalError === false) throw error;
  switch (error.kind) {
    case 'fix':
    case 'retry':
    case 'ask':
    case 'blocked':
      return { kind: 'refused' };
    case 'bug':
      throw error;
    default:
      error.kind satisfies never;
      throw error;
  }
};

// The fields beside it reach the source only once they stand in their own lists.
async function takes(
  command: Sourced,
  field: string,
  value: unknown,
  accepted: Readonly<Record<string, unknown>>,
) {
  const answer = await ask(command, field, accepted);
  switch (answer.kind) {
    case 'values':
      return Array.isArray(value)
        ? value.every(item => isListed(item, answer.values))
        : isListed(value, answer.values);
    case 'existing':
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

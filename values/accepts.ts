import { $try, RefusalError } from '@honeyglass/utils/ts';
import { isHeld } from '#core';
import type { Known, Sourced } from '#core';
import { asked } from './ask.ts';
import type { Asker } from './ask.ts';
import { isListed, judged, needsRefused } from './outside.ts';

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

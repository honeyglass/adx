/**
 * The steps adx derives around one page of a list: the following page, the first page, and the
 * command for one item.
 *
 * Call, Detail, listSteps: the call that answered, the command that shows one item in full, and
 * the steps after a page, each only where it helps.
 * firstPage: the step for a cursor that was refused.
 *
 * A page step is the same call with the fields --fields named, so each page is cut alike; the
 * following one adds the cursor the answer named. The command for one item takes the fields of
 * the call it has under the same name, as values from the call, and needs the field that takes
 * the key. A page whose items do not show the key, as when --fields left it out, names no such
 * command, since the caller has no key to give it.
 *
 * @example const steps = listSteps(answer.result, { target, given, fields, key }, detail);
 */
import { commandStep } from '../core/index.ts';
import type { Step, StepOption, Target } from '../core/index.ts';

/**
 * `given` is the input as a step carries it; `fields` the names --fields gave, if any; `key` the
 * field that names an item.
 */
export type Call = {
  target: Target;
  given: Readonly<Record<string, unknown>>;
  fields: readonly string[] | undefined;
  key: string | undefined;
};

/** The command whose field takes a key of the list with detailOf, and that field. */
export type Detail = { target: Target; field: string };

/**
 * @param listing - the page as the call answers it, cut to its outline or to --fields
 * @param call - the list call that answered
 * @param detail - the command that shows one item of the list in full, if the tool has one
 * @returns the step to the following page while `nextCursor` names one, then the step to the
 * command for one item while the page holds items that show the key
 */
export function listSteps(listing: unknown, call: Call, detail: Detail | undefined): Step[] {
  const nextCursor = isRecord(listing) ? listing.nextCursor : undefined;
  const items = isRecord(listing) ? listing.items : undefined;
  const page =
    typeof nextCursor === 'string' && nextCursor !== '' ? [pageStep(call, nextCursor)] : [];
  const keyed =
    Array.isArray(items) &&
    items.length > 0 &&
    items.every(item => isRecord(item) && call.key !== undefined && Object.hasOwn(item, call.key));
  const one = detail !== undefined && keyed ? [detailStep(detail, call.given)] : [];
  return [...page, ...one];
}

/** @returns the step to the first page: the same call without a cursor */
export const firstPage = (call: Call) =>
  commandStep(
    call.target,
    {},
    {
      fromCall: call.given,
      options: fieldsOf(call),
      description: 'the first page',
    },
  );

function pageStep(call: Call, cursor: string) {
  const options = [...fieldsOf(call), { option: 'page', value: cursor }];
  return commandStep(
    call.target,
    {},
    {
      fromCall: call.given,
      options,
      description: 'the following page',
    },
  );
}

const fieldsOf = (call: Call): StepOption[] =>
  call.fields === undefined ? [] : [{ option: 'fields', value: call.fields.join(',') }];

function detailStep(detail: Detail, given: Readonly<Record<string, unknown>>) {
  const fromCall = Object.fromEntries(
    Object.entries(given).filter(([key]) => key !== detail.field),
  );
  return commandStep<Record<string, unknown>, never>(detail.target, {}, { fromCall }).requires(
    detail.field,
  );
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && Array.isArray(value) === false;

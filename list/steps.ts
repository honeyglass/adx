import { commandStep, isRecord } from '#core';
import type { AdxFields, Step, Target } from '#core';

export type Call = {
  target: Target;
  given: Readonly<Record<string, unknown>>;
  fields: readonly string[] | undefined;
  key: string | undefined;
};

export type Detail = { target: Target; field: string };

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
  return commandStep(
    call.target,
    {},
    {
      fromCall: call.given,
      options: { ...fieldsOf(call), cursor },
      description: 'the following page',
    },
  );
}

const fieldsOf = (call: Call): Partial<AdxFields> =>
  call.fields === undefined ? {} : { fields: call.fields };

function detailStep(detail: Detail, given: Readonly<Record<string, unknown>>) {
  const fromCall = Object.fromEntries(
    Object.entries(given).filter(([key]) => key !== detail.field),
  );
  return commandStep<Record<string, unknown>, never>(detail.target, {}, { fromCall }).requires(
    detail.field,
  );
}

import { CHAIN_LIMIT } from './limits.ts';

export type HttpResponse = { status: number; headers: object };

export function firstIn<Value>(error: unknown, pick: (link: object) => Value | undefined) {
  return pickIn(error, pick, 0);
}

function pickIn<Value>(link: unknown, pick: (link: object) => Value | undefined, depth: number) {
  if (depth === CHAIN_LIMIT) return undefined;
  if (typeof link !== 'object' || link === null) return undefined;
  const picked: Value | undefined = pick(link);
  if (picked !== undefined) return picked;
  return pickIn('cause' in link ? link.cause : undefined, pick, depth + 1);
}

export const isHttpResponse = (link: object): link is HttpResponse =>
  'status' in link &&
  isStatus(link.status) &&
  'headers' in link &&
  typeof link.headers === 'object' &&
  link.headers !== null;

const isStatus = (value: unknown) =>
  typeof value === 'number' && Number.isInteger(value) && value >= 100 && value <= 599;

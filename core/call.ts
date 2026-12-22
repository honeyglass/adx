/**
 * The values of the call that runs, which a feature reads without a call at hand.
 *
 * entered, valueOf: runs work of a call with a value under a key, and the value of the call now.
 * refusing, holdIfRefusing: runs work while a refusal is answered, and holds back a request made
 * meanwhile, so a refusal never sends one.
 * hasHeld, throwIfHeld, isHeld: whether a request of the call was held back, a throw for it while a
 * refusal is answered, and whether an error is that of a request held back.
 *
 * A handler reads a file or a server through a value it imported, such as home.file(...) or
 * api.get(...), with no call at hand, so each call keeps its values in the store of its
 * surroundings, which survives its awaits: two calls at once, such as two run() of a test, each
 * read their own. A block lasts for the work it wraps only, so a request outside it goes out.
 *
 * @example return entered(call.scope, Located, call, work);
 */
import { RefusalError } from '@honeyglass/utils/ts';
import { isRecord } from './types.ts';
import type { Scope } from './types.ts';
import { HELD_KEY, REFUSING_KEY } from './limits.ts';

/** The store of the calls, which every call hands in; one per process. */
let calls: Scope | undefined;

/**
 * @param scope - the store of the call's surroundings
 * @param key - the key the feature reads its value by
 * @param value - the value of this call
 * @param work - the call, which reads the value
 * @returns what the work answers; its error is thrown as it came
 */
export function entered<Returned>(
  scope: Scope,
  key: object,
  value: unknown,
  work: () => Promise<Returned>,
) {
  calls = scope;
  return scope.run(key, value, work);
}

/** @returns the value under the key in the call that runs, or undefined */
export const valueOf = (key: object) => calls?.get(key);

/**
 * @param work - the part of a call that answers a refusal
 * @returns what the work answers, while every remote of the call is blocked
 */
export const refusing = <Returned>(work: () => Promise<Returned>) =>
  calls === undefined ? work() : calls.run(REFUSING_KEY, true, work);

/**
 * The one place that holds a request back, so none is held back without its record.
 *
 * The hold is recorded here, not read from the error it throws: code of an author asked for the
 * request, and may catch that error and answer as if a server had. The record is one for the whole
 * call: a module of the author may share one request between sources, so a hold in one of them says
 * nothing about which others it reaches. The record of each outer call is marked too, since a
 * source may call another command.
 *
 * @throws the refusal of the request, while a refusal is answered
 */
export function holdIfRefusing() {
  if (valueOf(REFUSING_KEY) === undefined) return;
  let record = valueOf(HELD_KEY);
  while (isRecord(record)) {
    record.isHeld = true;
    record = record.outer;
  }
  throw new Held();
}

/** @returns whether a request of the call that runs, or of a call inside it, was held back */
export function hasHeld() {
  const record = valueOf(HELD_KEY);
  return isRecord(record) && record.isHeld === true;
}

/**
 * It throws in no live call, which can ask the server itself.
 *
 * @throws the refusal of a request held back, while a refusal is answered and once the call that
 * runs held one back
 */
export function throwIfHeld() {
  if (valueOf(REFUSING_KEY) !== undefined && hasHeld()) throw new Held();
}

/** A request that the block held back; the source that asked for it cannot tell its response. */
class Held extends RefusalError {
  constructor() {
    super({
      kind: 'retry',
      step: 'remote',
      reason: 'a request was held back, since adx sends none while it answers a refusal',
      next: 'call the command again once the refusal is fixed',
    });
  }
}

export const isHeld = (error: unknown) => error instanceof Held;

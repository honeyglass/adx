/**
 * What each call starts with: the stored kinds its tool lists, so another is refused when used, and
 * the record of a request it held back.
 *
 * listing: runs the work of a call with the kinds its tool lists in `stored` and a new record.
 * unlisted: the refusal of a kind the tool of the running call does not list.
 *
 * Which kinds a handler reads or writes shows only when it does, so a read or a write inside a
 * call of a kind its tool does not list is the tool's bug. Outside any call, such as a test that
 * calls `parse`, there is no tool, so nothing is refused there.
 *
 * Each way into a call passes listing() once, so the record is entered here: one for the whole
 * call. A call inside another gets a record of its own that names the outer one, so a request held
 * back in it counts for the calls around it too, and a later call inside them starts with no hold.
 *
 * @example const refusal = unlisted(Friend, 'reads'); if (refusal !== undefined) throw refusal;
 */
import { entered, valueOf } from './call.ts';
import { declaration } from './issues.ts';
import { refusedWith } from './refused.ts';
import { HELD_KEY, NOTHING_CHANGED } from './limits.ts';
import type { Scope } from './types.ts';

/** The kinds one call's tool lists, which every read of a stored text in that call checks. */
class Listed {
  readonly tool: string;
  readonly kinds: readonly object[];

  constructor(tool: string, kinds: readonly object[]) {
    this.tool = tool;
    this.kinds = kinds;
  }
}

/**
 * @param scope - the store of the call's surroundings
 * @param tool - the name of the tool and the kinds it lists
 * @param work - the call, which reads stored texts
 * @returns what the work answers; its error is thrown as it came
 */
export const listing = <Returned>(
  scope: Scope,
  tool: { name: string; stored: readonly object[] },
  work: () => Promise<Returned>,
) =>
  entered(scope, Listed, new Listed(tool.name, tool.stored), () =>
    entered(scope, HELD_KEY, { isHeld: false, outer: valueOf(HELD_KEY) }, work),
  );

/**
 * @param kind - the stored kind a handler uses
 * @param use - what the handler does with it, for the message
 * @returns a DECLARATION refusal for a kind the running call's tool does not list, else undefined
 */
export function unlisted(kind: { name: string }, use: 'reads' | 'writes') {
  const listed = valueOf(Listed);
  if (listed instanceof Listed && listed.kinds.includes(kind) === false) {
    const message = `${listed.tool} ${use} the stored kind ${kind.name}, and does not list it in stored`;
    return refusedWith([declaration.issue(message)], NOTHING_CHANGED);
  }
  return undefined;
}

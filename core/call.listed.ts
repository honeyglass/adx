import { entered, valueOf } from './call.ts';
import { declaration } from './issues.ts';
import { refusedWith } from './refused.ts';
import { HELD_KEY, NOTHING_CHANGED } from './limits.ts';
import type { Scope } from './types.ts';

class Listed {
  readonly tool: string;
  readonly kinds: readonly object[];

  constructor(tool: string, kinds: readonly object[]) {
    this.tool = tool;
    this.kinds = kinds;
  }
}

export const listing = <Returned>(
  scope: Scope,
  tool: { name: string; stored: readonly object[] },
  work: () => Promise<Returned>,
) =>
  entered(scope, Listed, new Listed(tool.name, tool.stored), () =>
    entered(scope, HELD_KEY, { isHeld: false, outer: valueOf(HELD_KEY) }, work),
  );

export function unlisted(kind: { name: string }, use: 'reads' | 'writes') {
  const listed = valueOf(Listed);
  if (listed instanceof Listed && listed.kinds.includes(kind) === false) {
    const message = `${listed.tool} ${use} the stored kind ${kind.name}, and does not list it in stored`;
    return refusedWith([declaration.issue(message)], NOTHING_CHANGED);
  }
  return undefined;
}

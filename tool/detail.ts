/**
 * The command that shows one item of a list in full: one whose field takes a key of the list
 * with detailOf.
 *
 * detailsOf: every such command the tool lists, each with that field.
 *
 * The answer of a list names the one it finds, and the setup refuses a second one, so the step
 * after a page never depends on the order of the table.
 *
 * @example const [detail] = detailsOf(spec, runner);
 */
import { runnerOf, runnersIn } from '#command';
import type { Runner } from '#command';
import type { Detail } from '#list';
import { refOf } from '#values';
import type { ResolvedSpec } from './tool.ts';

/**
 * @param spec - what the call reads of the tool
 * @param list - the list command
 * @returns each command of the tool with a field whose source is detailOf(list)
 */
export function detailsOf(spec: ResolvedSpec, list: Runner): (Detail & { target: Runner })[] {
  return [...runnersIn(spec.commands)].flatMap(runner =>
    runner.fields().flatMap(({ field }) => {
      const source = runner.sourceOf(field);
      const ref = source === undefined ? undefined : refOf(source);
      const shows = ref?.role === 'detail' && runnerOf(ref.list) === list;
      return shows ? [{ target: runner, field }] : [];
    }),
  );
}

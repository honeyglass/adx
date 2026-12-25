import { runnerOf, runnersIn } from '#command';
import type { Runner } from '#command';
import type { Detail } from '#list';
import { refOf } from '#values';
import type { ResolvedSpec } from './tool.ts';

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

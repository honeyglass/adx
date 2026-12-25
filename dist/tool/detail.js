import { runnerOf, runnersIn } from '#command';
import { refOf } from '#values';
export function detailsOf(spec, list) {
    return [...runnersIn(spec.commands)].flatMap(runner => runner.fields().flatMap(({ field }) => {
        const source = runner.sourceOf(field);
        const ref = source === undefined ? undefined : refOf(source);
        const shows = ref?.role === 'detail' && runnerOf(ref.list) === list;
        return shows ? [{ target: runner, field }] : [];
    }));
}

import { placeAll } from '#command';
import { rootOptions } from '#files';
import { act } from '#remote';
import { sources } from '#values';
import { inScratch } from "./scene.js";
import { main } from "./tool.main.js";
import { called } from "./through.js";
const specs = new WeakMap();
export function tool(spec) {
    const resolved = {
        name: spec.name,
        version: spec.version,
        description: spec.description,
        skill: spec.skill,
        commands: spec.commands,
        roots: spec.roots ?? [],
        remotes: spec.remotes ?? [],
        programs: spec.programs ?? [],
        stored: spec.stored ?? [],
        schemas: spec.schemas ?? {},
        next: spec.next ?? [],
        start: spec.start,
    };
    const roots = rootOptions(resolved.roots);
    placeAll(resolved.commands, {
        name: resolved.name,
        through: ({ runner, input, samples: { env, seed, mocks }, write }) => inScratch(resolved, { env, seed, mocks }, around => called(resolved, { runner, input }, around, write)),
        sources,
        roots,
        act,
    });
    const made = { main: () => main(resolved) };
    specs.set(made, resolved);
    return made;
}
export const specOf = (made) => specs.get(made);

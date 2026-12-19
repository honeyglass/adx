/**
 * The tool: its commands put together, and main(), which runs one call.
 *
 * Tool, ToolSpec, ResolvedSpec, tool: the tool, what tool() takes, what a call reads of it,
 * and tool().
 * specOf: the spec of a tool that tool() made, for the test kit, which gets only the tool.
 *
 * Nothing is checked when tool() is called: a tool is built when its file loads, and a check
 * belongs in main() or the call. tool() only gives each command the words that call it, the
 * way the tool answers a call of it, so invoke answers as the tool prints, the sources of its
 * fields, the roots of the tool, whose options every command takes, and the send of `apply`. A schema is kept as
 * given: `schema` reads it, and an INVALID_INPUT issue finds it by its value.
 *
 * @example export const hello = tool({ name: 'hello', version: '0.1.0', description: 'greets', commands: { greet } });
 */
import { placeAll } from '#command';
import { rootOptions } from '#files';
import { act } from '#remote';
import { sources } from '#values';
import { inScratch } from "./scene.js";
import { main } from "./tool.main.js";
import { called } from "./through.js";
/** A tool knows its spec; the table lets run() of the test kit find it from the tool alone. */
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
        // An allow-list: invoke reads its variables, seed and mocks, and nothing else a value beside
        // them holds, such as the working directory or the programs run() takes.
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

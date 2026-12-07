/**
 * A program a tool declares, and the port to the programs of the system, which program/ runs one
 * through.
 *
 * Program, Arg, RunDir, LinkedDir, Inside, Beside: a program a tool declares, one argument of a
 * run, a place inside the directory of a run, a directory a run links in, and the texts that name a
 * place inside that directory or a directory beside the program.
 * runDirAt, runPlaceOf: the value that stands for a place inside the directory of a run, and its place.
 * linkedDir, linkOf, Link: a directory a run may link in, and where it lies once the run asks.
 * RunPart, Laid, Play, RunCall: one part of an argument, one entry laid into the directory of a
 * run, what stands in for the start, and one whole run.
 * RunEnded, RunBroken, RunResult: a run that came to its end, one that did not, and either.
 * Programs: the port.
 *
 * The types stand in core/, since files/ makes the directory of a root a run links in, tool/ lists
 * the programs and program/ runs them. The directory of a run is made, filled, used and removed
 * behind the port, and its path never crosses it: an argument names a place inside by `inside`,
 * the adapter writes the path into the argument at the start, and what the program wrote comes
 * back with every path of the directory named relative to it. So no value above the port can hand
 * a handler a path. The two values a handler holds, a place and a linked directory, are frozen
 * objects without a member; what each stands for lies in a table of this file.
 *
 * @example const result = await around.programs.run({ args, inputs, output: 'cv.pdf', limit, env, ms, keep, play: { file } });
 */
class Place {
}
/** `undefined` is the directory itself, which only `runDir()` without an argument names. */
const places = new WeakMap();
/** @returns the value that stands for the place; nothing is checked until the run */
export function runDirAt(path) {
    const made = Object.freeze(new Place());
    places.set(made, path);
    return made;
}
/** @returns the place a value of runDirAt stands for, or `none` for any other value */
export const runPlaceOf = (value) => typeof value === 'object' && value !== null && places.has(value)
    ? { path: places.get(value) }
    : 'none';
class Linked {
}
const links = new WeakMap();
/** @returns the value that stands for the directory; nothing is looked up until the run */
export function linkedDir(link) {
    const made = Object.freeze(new Linked());
    links.set(made, link);
    return made;
}
/** @returns where a directory of linkedDir lies, or undefined for any other value */
export const linkOf = (value) => typeof value === 'object' && value !== null ? links.get(value) : undefined;

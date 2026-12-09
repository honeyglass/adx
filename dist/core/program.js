/**
 * A declared program, and the port to the programs of the system, which program/ runs it through.
 *
 * Program, Arg, Inside, Beside, InsideKeys: a program a tool declares, one argument of a run, the
 * texts that name a place inside the directory of a run or a directory beside the program, and the
 * type that makes the entry of a key naming no such place `never`.
 * RunDir, runDirAt, runPlaceOf, LinkedDir, linkedDir, linkOf, Link: a place inside the directory
 * of a run and a directory a run links in, frozen values with no member, and what each stands for.
 * Programs, RunCall, RunPart, Laid, Play, RunEnded, RunBroken, RunResult: the port, a whole run,
 * a part of an argument, an entry laid in its directory, the start or a mock's play, its outcome.
 *
 * The types stand in core/, since files/ makes the directory of a root a run links in, tool/ lists
 * the programs and program/ runs them. The directory of a run is made, filled, used and removed
 * behind the port, and its path never crosses it: an argument names a place inside by `inside`,
 * and what the program wrote comes back with every path of the directory named relative to it.
 * So no value above the port can hand a handler a path: what one stands for lies in a table here.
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

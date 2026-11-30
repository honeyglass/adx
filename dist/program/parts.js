/**
 * The arguments of a run and the values of its variables: texts, and places inside the folder
 * of the run that adx writes itself.
 *
 * runDir: a place inside the folder of a run, as a handler names it and cannot read it.
 * partsOf: one argument or one value as the port takes it, a list of parts.
 * textsOf: the texts among parts, which a message strikes out where they are values of `env`.
 * shownArgs: the arguments as the record of a run names them, each place by its name.
 *
 * A handler gets no path (decision 105), and LibreOffice takes the folder of its profile only as
 * an absolute address, so adx writes the path into the argument itself. What runDir answers
 * holds nothing: a frozen object without a member, whose place lies in a table of core/. The
 * path is built behind the port, at the start of the process, and is stored nowhere, so no text
 * of a handler holds a pattern to escape, and nothing a handler can read gives the path.
 *
 * @example args: ['--headless', ['-env:UserInstallation=file://', runDir('profile')]]
 */
import { runDirAt, runPlaceOf } from "../core/index.js";
export function runDir(rel) {
    return runDirAt(rel);
}
/**
 * The folder itself is only `runDir()`: an empty text names no place, as the port has it too.
 *
 * @param arg - one argument, or one value of `env`, as the handler gave it
 * @returns its parts; `empty` for a place made from an empty text; undefined when it is neither
 * a text nor a list of texts and places that runDir made, or when a text of it holds a NUL,
 * which no argument can hold
 */
export function partsOf(arg) {
    if (typeof arg !== 'string' && Array.isArray(arg) === false)
        return undefined;
    const given = typeof arg === 'string' ? [arg] : arg;
    const parts = [];
    for (const part of given.map(partOf)) {
        if (part === undefined || part === 'empty')
            return part;
        parts.push(part);
    }
    return parts;
}
function partOf(part) {
    if (typeof part === 'string')
        return part.includes('\0') ? undefined : part;
    const at = runPlaceOf(part);
    if (at === 'none')
        return undefined;
    if (at.rel === '')
        return 'empty';
    return { inside: at.rel ?? '' };
}
/** @returns each text among the parts that is not empty */
export const textsOf = (parts) => parts.filter(part => typeof part === 'string').filter(text => text !== '');
/**
 * A place of the folder of a run is named by its name in the folder, as a message names it
 * (decision 100): the place `profile` as `profile`, the folder itself as `.`.
 *
 * @returns each argument as one text
 */
export const shownArgs = (args) => args.map(parts => parts.map(part => (typeof part === 'string' ? part : part.inside || '.')).join(''));

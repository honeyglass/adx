import { EXIT_MAX } from "./limits.js";
const exits = new WeakMap();
const stands = new WeakMap();
const hearers = new WeakMap();
/** A run that ended with the code, a whole number from 0 to 255, and wrote the text as its error output. */
export function exit(code, text = '') {
    const made = { code };
    exits.set(made, text);
    return made;
}
export function fake(program, stood) {
    return standing(program, stood);
}
/**
 * The fake of a program, for the test kit, whose own fake() takes a remote too. What it stands
 * for is kept as given and read when a run asks.
 */
export function standing(program, stood) {
    const made = { program };
    stands.set(made, stood);
    return made;
}
/**
 * @param made - a fake of a program that a test made
 * @param hear - gets each run the fake answers, as one command line
 * @returns a fake of the same program that stands for the same
 */
export function heard(made, hear) {
    const copy = { program: made.program };
    stands.set(copy, stands.get(made));
    hearers.set(copy, hear);
    return copy;
}
/** @returns who hears the runs of the fake, or undefined */
export const hearerOf = (made) => hearers.get(made);
/**
 * @param made - the fake of the program that runs
 * @returns what the port plays, `missing` for a program at none of its paths, or undefined for
 * a fake that stands for nothing a fake may: a value fake() did not make, or one that is
 * neither files as bytes, an exit() of an exit code, 'missing' nor 'timeout'
 */
export function playOf(made) {
    const stood = stands.get(made);
    if (stood === 'missing')
        return 'missing';
    if (stood === 'timeout')
        return { late: true };
    if (typeof stood !== 'object' || stood === null)
        return undefined;
    const said = exits.get(stood);
    if (said !== undefined) {
        return 'code' in stood && isExitCode(stood.code) ? { exit: stood.code, said } : undefined;
    }
    const leaves = Object.entries(stood);
    if (leaves.every((entry) => entry[1] instanceof Uint8Array)) {
        return { leaves: leaves.map(([rel, bytes]) => ({ rel, bytes })) };
    }
    return undefined;
}
/** An allow-list: the exit codes a process ends with, whole numbers from 0 to EXIT_MAX. */
const isExitCode = (code) => typeof code === 'number' && Number.isInteger(code) && code >= 0 && code <= EXIT_MAX;

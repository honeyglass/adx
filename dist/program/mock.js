import { EXIT_MAX } from "./limits.js";
const exits = new WeakMap();
const stands = new WeakMap();
const hearers = new WeakMap();
export function exit(code, stderr = '') {
    const made = { code };
    exits.set(made, stderr);
    return made;
}
export function mock(program, stood) {
    return standing(program, stood);
}
export function standing(program, stood) {
    const made = { program };
    stands.set(made, stood);
    return made;
}
export function heard(made, hear) {
    const copy = { program: made.program };
    stands.set(copy, stands.get(made));
    hearers.set(copy, hear);
    return copy;
}
export const hearerOf = (made) => hearers.get(made);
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
        return { leaves: leaves.map(([path, bytes]) => ({ path, bytes })) };
    }
    return undefined;
}
const isExitCode = (code) => typeof code === 'number' && Number.isInteger(code) && code >= 0 && code <= EXIT_MAX;

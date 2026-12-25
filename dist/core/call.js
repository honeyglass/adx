import { RefusalError } from '@honeyglass/utils/ts';
import { isRecord } from "./types.js";
import { HELD_KEY, REFUSING_KEY } from "./limits.js";
let calls;
export function entered(scope, key, value, work) {
    calls = scope;
    return scope.run(key, value, work);
}
export const valueOf = (key) => calls?.get(key);
export const refusing = (work) => calls === undefined ? work() : calls.run(REFUSING_KEY, true, work);
export function holdIfRefusing() {
    if (valueOf(REFUSING_KEY) === undefined)
        return;
    let record = valueOf(HELD_KEY);
    while (isRecord(record)) {
        record.isHeld = true;
        record = record.outer;
    }
    throw new Held();
}
export function hasHeld() {
    const record = valueOf(HELD_KEY);
    return isRecord(record) && record.isHeld === true;
}
export function throwIfHeld() {
    if (valueOf(REFUSING_KEY) !== undefined && hasHeld())
        throw new Held();
}
class Held extends RefusalError {
    constructor() {
        super({
            kind: 'retry',
            step: 'remote',
            reason: 'a request was held back, since adx sends none while it answers a refusal',
            next: 'call the command again once the refusal is fixed',
        });
    }
}
export const isHeld = (error) => error instanceof Held;

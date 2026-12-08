const partsByStep = new WeakMap();
/** Each method answers a new step, so a step a tool keeps, such as in a hint, never changes. */
class Planned {
    description;
    #parts;
    constructor(parts) {
        this.description = parts.description;
        this.#parts = parts;
        partsByStep.set(this, parts);
    }
    requires(...fields) {
        return new Planned({ ...this.#parts, required: [...this.#parts.required, ...fields] });
    }
    carry(...fields) {
        return new Planned({ ...this.#parts, carried: [...this.#parts.carried, ...fields] });
    }
    lists(field) {
        return new Planned({ ...this.#parts, listed: field });
    }
}
/**
 * @param target - the command the step names
 * @param given - the fields the step gives, as a caller writes them
 * @param parts - the options of adx the step gives, such as replace; what it does, when it is
 * not what the command does, as a following page; and the values it takes from the call
 * @returns the step, which requires, carries and lists nothing yet
 */
export function commandStep(target, given, parts = {}) {
    return new Planned({
        description: parts.description ?? target.description,
        target,
        given,
        fromCall: parts.fromCall ?? {},
        required: [],
        carried: [],
        listed: undefined,
        options: parts.options ?? [],
    });
}
/** @returns the parts of a step to a command, or undefined for any other step */
export const partsOfStep = (step) => partsByStep.get(step);

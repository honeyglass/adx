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
 * @param options - the options of adx the step gives, such as replace
 * @param description - what the step does, when it is not what the command does, as a following page
 * @returns the step, which requires, carries and lists nothing yet
 */
export function commandStep(target, given, options = [], description = target.description) {
    const parts = {
        description,
        target,
        given,
        required: [],
        carried: [],
        listed: undefined,
        options,
    };
    return new Planned(parts);
}
/** @returns the parts of a step to a command, or undefined for any other step */
export const partsOfStep = (step) => partsByStep.get(step);

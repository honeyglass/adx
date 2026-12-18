import { declaration } from "./issues.js";
import { UNKNOWN_STATE } from "./limits.js";
import { refusedWith } from "./refused.js";
import { wordsOf } from "./words.js";
import { lineOf } from "./words.line.js";
import { quoted, shows } from "./words.quote.js";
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
const namesBySchemaStep = new WeakMap();
/**
 * @param description - what the step does
 * @param name - a schema or a command by its words, '' for every command
 * @returns the step to `schema` with that name
 */
export function schemaStep(description, name) {
    const step = { description };
    namesBySchemaStep.set(step, name);
    return step;
}
/** @returns the name a step to `schema` shows, '' for every command, undefined for any other step */
export const schemaNameOf = (step) => namesBySchemaStep.get(step);
/**
 * A line written by hand goes out only as one plain call, so a value pasted into it never runs as
 * a second command; one with a character that does not show goes out written again from its
 * words, as adx writes a line.
 *
 * @param step - a static step: one for the person, or one that holds its line
 * @returns the step as the answer writes it
 * @throws a bug refusal, DECLARATION, for a step to a command or to `schema`, whose line only a
 * call of the tool writes, and for a line that is no plain call
 */
export function staticStepAnswer(step) {
    if (partsOfStep(step) !== undefined || schemaNameOf(step) !== undefined) {
        const message = `a step names the command that ${step.description}, and only a call of the tool writes its line`;
        throw refusedWith([declaration.issue(message)], UNKNOWN_STATE);
    }
    if (step.command === undefined)
        return { description: step.description };
    const words = wordsOf(step.command);
    if (words === undefined) {
        const message = `a step names the command ${quoted(step.command)}, which is no plain call`;
        throw refusedWith([declaration.issue(message)], UNKNOWN_STATE);
    }
    return {
        description: step.description,
        command: shows(step.command) ? step.command : lineOf(words),
    };
}

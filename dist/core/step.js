import { declaration } from "./issues.js";
import { UNKNOWN_STATE } from "./limits.js";
import { refusedWith } from "./refused.js";
/**
 * @param target - a command
 * @returns how a message names the command: its call, such as `hello greet`, or what it does while
 * no tool lists it, such as `the command that greets one person`
 */
export const callText = (target) => target.call === undefined ? `the command that ${target.description}` : target.call.join(' ');
// The one table that knows every step a maker of this file made.
const originsByStep = new WeakMap();
/** Each method answers a new step, so a step a tool keeps, such as in an after, never changes. */
class Planned {
    description;
    #parts;
    constructor(parts) {
        this.description = parts.description;
        this.#parts = parts;
        originsByStep.set(this, { kind: 'command', parts });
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
        options: parts.options ?? {},
    });
}
/**
 * A step that holds only its description, and no parts of a command: one to `schema`, to a call of
 * adx's own, or for the person. The table holds what it was made of.
 */
class Described {
    description;
    constructor(description, origin) {
        this.description = description;
        originsByStep.set(this, origin);
    }
}
/** @returns whether a maker of this file made the value */
export const isStep = (value) => typeof value === 'object' && value !== null && originsByStep.has(value);
const originOf = (step) => originsByStep.get(step);
/** @returns the parts of a step to a command, or undefined for any other step */
export const partsOfStep = (step) => {
    const origin = originOf(step);
    return origin?.kind === 'command' ? origin.parts : undefined;
};
/** A step for the person: it has a description and no command. */
export const step = (description) => new Described(description, { kind: 'person' });
/**
 * @param description - what the step does
 * @param name - a schema or a command by its words, '' for every command
 * @returns the step to `schema` with that name
 */
export const schemaStep = (description, name) => new Described(description, { kind: 'schema', name });
/**
 * @returns the name a step to `schema` shows, '' for every command, undefined for any other step
 */
export const schemaNameOf = (step) => {
    const origin = originOf(step);
    return origin?.kind === 'schema' ? origin.name : undefined;
};
/**
 * A step to a call of adx's own, by its words, the program first: `['hello', 'schema', 'greet']`.
 */
export const callStep = (description, words) => new Described(description, { kind: 'call', words: [...words] });
/** @returns the words of a step callStep made, or undefined for any other step */
export const wordsOfStep = (step) => {
    const origin = originOf(step);
    return origin?.kind === 'call' ? origin.words : undefined;
};
/**
 * @param owner - what the step belongs to, such as a call, an issue or an after
 * @returns the DECLARATION issue of a value no maker of a step made
 */
export const unmadeStepIssue = (owner) => declaration.issue(`a step of ${owner} was not made by command.step(), schema.step() or step()`);
// The DECLARATION issue of a step that only a call of the tool writes, where no call does.
const uncalledStepIssue = (description) => declaration.issue(`a step names the command that ${description}, and only a call of the tool writes its line`);
/**
 * @param step - a static step: one for the person, or one to a call of adx's own
 * @param owner - what the step belongs to, as the message of a value no maker of a step made names
 * it
 * @returns a step for the person or to a call of adx's own, as an answer holds it
 * @throws a bug refusal, DECLARATION, for a step to a command or to `schema`, which only a call
 * of the tool resolves, and for a value no maker of a step made
 */
export function staticStepAnswer(step, owner) {
    const origin = isStep(step) ? originOf(step) : undefined;
    if (origin === undefined)
        throw refusedWith([unmadeStepIssue(owner)], UNKNOWN_STATE);
    if (origin.kind === 'command' || origin.kind === 'schema') {
        throw refusedWith([uncalledStepIssue(step.description)], UNKNOWN_STATE);
    }
    if (origin.kind === 'person')
        return { kind: 'person', description: step.description };
    return { kind: 'call', description: step.description, words: origin.words };
}
/**
 * Where no tool answers, such as for invoke of a command no tool lists, a step for the person is
 * the only one a way can write.
 *
 * @param step - a resolved step
 * @returns the step for the person as every way writes it
 * @throws a bug refusal, DECLARATION, for any other step: only a call of the tool writes it
 */
export function personStep(step) {
    if (step.kind === 'person')
        return { description: step.description };
    throw refusedWith([uncalledStepIssue(step.description)], UNKNOWN_STATE);
}

import { declaration, internalError } from "./issues.js";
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
 * adx's own, to the fields of an answer, or for the person. The table holds what it was made of.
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
 * @param name - a schema or a command by its words, '' for every command, which the call that
 * answers the step checks
 * @returns the step to `schema` with that name
 */
export const schemaStep = (description, name) => new Described(description, { kind: 'schema', name, known: false });
/**
 * A step to `schema` with a name adx knows by the way the step is made: the words of the command
 * the step belongs to, or '' for every command. No call checks it, so it resolves without one.
 */
export const knownSchemaStep = (description, name) => new Described(description, { kind: 'schema', name, known: true });
/**
 * @returns the name of a step schemaStep made, which the call that answers it checks, '' for every
 * command, undefined for any other step
 */
export const schemaNameOf = (step) => {
    const origin = originOf(step);
    return origin?.kind === 'schema' && origin.known === false ? origin.name : undefined;
};
/**
 * A step to a call of adx's own, by its words, the program first: `['hello', '--version']`.
 */
export const callStep = (description, words) => new Described(description, { kind: 'call', words: [...words] });
/** @returns the words of a step callStep made, or undefined for any other step */
export const wordsOfStep = (step) => {
    const origin = originOf(step);
    return origin?.kind === 'call' ? origin.words : undefined;
};
/**
 * A step to the call that lists the fields a command answers, by the words of the command, the
 * tool first, and the field of adx that lists them, with its option as the command reads it: on
 * the command line the option `--fields` alone.
 */
export const fieldsStep = (description, call, listed) => new Described(description, { kind: 'fields', call: [...call], listed });
/**
 * @param owner - what the step belongs to, such as a call, an issue or an after
 * @returns the DECLARATION issue of a value no maker of a step made
 */
export const unmadeStepIssue = (owner) => declaration.issue(`a step of ${owner} was not made by command.step(), schema.step() or step()`);
// The DECLARATION issue of a step that only a call of the tool writes, where no call does.
const uncalledStepIssue = (description) => declaration.issue(`a step names the command that ${description}, and only a call of the tool writes its line`);
/**
 * A step to the fields of an answer names the command and lists the field it was made with, with
 * no value, so the call lists the fields; it gives nothing.
 *
 * @param step - a static step: one for the person, to a call of adx's own, to `schema` by a name
 * adx knows, or to the fields of an answer
 * @param owner - what the step belongs to, as the message of a value no maker of a step made names
 * it
 * @returns the step as an answer holds it
 * @throws a bug refusal, DECLARATION, for a step to a command or to `schema` by a name a call
 * checks, which only a call of the tool resolves, and for a value no maker of a step made
 */
export function staticStepAnswer(step, owner) {
    const origin = isStep(step) ? originOf(step) : undefined;
    if (origin === undefined)
        throw refusedWith([unmadeStepIssue(owner)], UNKNOWN_STATE);
    const { description } = step;
    switch (origin.kind) {
        case 'person':
            return { kind: 'person', description };
        case 'call':
            return { kind: 'call', description, words: origin.words };
        case 'schema':
            if (origin.known)
                return { kind: 'schema', description, name: origin.name };
            throw refusedWith([uncalledStepIssue(description)], UNKNOWN_STATE);
        case 'fields':
            return {
                kind: 'command',
                description,
                call: origin.call,
                given: [],
                directories: [],
                listed: origin.listed,
                options: {},
                requires: [],
            };
        case 'command':
            throw refusedWith([uncalledStepIssue(description)], UNKNOWN_STATE);
    }
}
/**
 * Where no tool answers, such as for invoke of a command no tool lists, a step for the person is
 * the only one a way can write.
 *
 * @param step - a resolved step
 * @returns the step for the person as every way writes it
 * @throws a bug refusal, INTERNAL_ERROR, for any other step: only adx makes one that reaches here,
 * and no way writes it where no tool answers
 */
export function personStep(step) {
    if (step.kind === 'person')
        return { description: step.description };
    const message = `a step names the command that ${step.description}, and no way writes it where no tool answers`;
    throw refusedWith([internalError.issue(message)], UNKNOWN_STATE);
}

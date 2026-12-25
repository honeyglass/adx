import { declaration, internalError } from "./issues.js";
import { UNKNOWN_STATE } from "./limits.js";
import { refusedWith } from "./refused.js";
export const callText = (target) => target.call === undefined ? `the command that ${target.description}` : target.call.join(' ');
const originsByStep = new WeakMap();
// Each method answers a new step, so a step a tool keeps, such as in an after, never changes.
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
class Described {
    description;
    constructor(description, origin) {
        this.description = description;
        originsByStep.set(this, origin);
    }
}
export const isStep = (value) => typeof value === 'object' && value !== null && originsByStep.has(value);
const originOf = (step) => originsByStep.get(step);
export const partsOfStep = (step) => {
    const origin = originOf(step);
    return origin?.kind === 'command' ? origin.parts : undefined;
};
export const step = (description) => new Described(description, { kind: 'person' });
export const schemaStep = (description, name) => new Described(description, { kind: 'schema', name, known: false });
export const knownSchemaStep = (description, name) => new Described(description, { kind: 'schema', name, known: true });
export const schemaNameOf = (step) => {
    const origin = originOf(step);
    return origin?.kind === 'schema' && origin.known === false ? origin.name : undefined;
};
export const callStep = (description, words) => new Described(description, { kind: 'call', words: [...words] });
export const wordsOfStep = (step) => {
    const origin = originOf(step);
    return origin?.kind === 'call' ? origin.words : undefined;
};
export const fieldsStep = (description, call, listed) => new Described(description, { kind: 'fields', call: [...call], listed });
export const unmadeStepIssue = (owner) => declaration.issue(`a step of ${owner} was not made by command.step(), schema.step() or step()`);
const uncalledStepIssue = (description) => declaration.issue(`a step names the command that ${description}, and only a call of the tool writes its line`);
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
export function personStep(step) {
    if (step.kind === 'person')
        return { description: step.description };
    const message = `a step names the command that ${step.description}, and no way writes it where no tool answers`;
    throw refusedWith([internalError.issue(message)], UNKNOWN_STATE);
}

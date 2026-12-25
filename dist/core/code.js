import { isPath, isPlace, Issue, unplaced } from "./issue.js";
import { DECLARATION_FACTS } from "./limits.js";
const made = new Map();
export function code(name, action, hint) {
    const facts = { code: name, action, hint };
    const declared = new Declared(facts);
    made.set(declared, facts);
    return declared;
}
export const codesMade = () => [...made.keys()];
export function isCode(value) {
    const known = made;
    return known.has(value);
}
export function factsOf(declared) {
    const facts = made.get(declared);
    if (facts === undefined)
        throw new TypeError('factsOf reads only a code that code() made');
    return facts;
}
class Declared {
    #facts;
    constructor(facts) {
        this.#facts = facts;
    }
    at(path, message) {
        if (typeof message !== 'string')
            return this.#unsaid();
        if (isPlace(path) === false)
            return unplaced(this.#facts.code);
        if (isPath(path))
            return new Issue(this.#facts.code, path, this.#partsOf(message));
        if (typeof path === 'string')
            return new Issue(this.#facts.code, [path], this.#partsOf(message));
        return this.issue(message).at(path);
    }
    issue(message) {
        if (typeof message !== 'string')
            return this.#unsaid();
        return new Issue(this.#facts.code, undefined, this.#partsOf(message));
    }
    #partsOf(message) {
        const { action, hint } = this.#facts;
        return { action, message, hint };
    }
    // Answered, not thrown: a tool may raise an issue while its files load, where no call catches it.
    #unsaid() {
        const { action, hint } = DECLARATION_FACTS;
        const message = `the code ${this.#facts.code} raised an issue without a message`;
        return new Issue(DECLARATION_FACTS.code, undefined, { action, message, hint });
    }
}

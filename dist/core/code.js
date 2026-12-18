import { atRoot, Issue } from "./issue.js";
import { DECLARATION_FACTS } from "./limits.js";
/**
 * The one registry of the process, which code() fills and nothing empties: each code, in the
 * order code() made them, with the facts it holds itself.
 */
const made = new Map();
export function code(name, action, hint) {
    const facts = { code: name, action, hint };
    const declared = new Declared(facts);
    made.set(declared, facts);
    return declared;
}
export const codesMade = () => [...made.keys()];
/** A code is one that code() made: the one registry of the process knows each. */
export function isCode(value) {
    const known = made;
    return known.has(value);
}
/**
 * Only code() makes a code, and every caller passes one it made, so a value the table lacks is a
 * bug of adx: it throws, and the one $try of the call answers it as a bug.
 *
 * @throws a TypeError for a value code() did not make
 */
export function factsOf(declared) {
    const facts = made.get(declared);
    if (facts === undefined)
        throw new TypeError('factsOf reads only a code that code() made');
    return facts;
}
// A root is the one object `.at` takes that is no list.
const isPath = (path) => Array.isArray(path);
class Declared {
    #facts;
    constructor(facts) {
        this.#facts = facts;
    }
    at(path, message) {
        if (typeof message !== 'string')
            return this.#unsaid();
        if (isPath(path))
            return new Issue(this.#facts.code, path, this.#partsOf(message));
        if (typeof path === 'string')
            return new Issue(this.#facts.code, [path], this.#partsOf(message));
        return atRoot(this.issue(message), path);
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
    // The DECLARATION of core/issues.ts, which code.ts cannot import: issues.ts calls code() as it
    // loads. It stands at no place, even for at(place): it speaks of the tool's declaration, not of
    // the input.
    #unsaid() {
        const { action, hint } = DECLARATION_FACTS;
        const message = `the code ${this.#facts.code} raised an issue without a message`;
        return new Issue(DECLARATION_FACTS.code, undefined, { action, message, hint });
    }
}

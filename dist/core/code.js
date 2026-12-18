import { atRoot, Issue } from "./issue.js";
import { DECLARATION_FACTS } from "./limits.js";
/**
 * The one registry of the process, which code() fills and nothing empties: each code, in the
 * order code() made them, with its facts.
 */
const made = new Map();
export function code(name, action, hint) {
    const declared = new Declared(name, action, hint);
    made.set(declared, { code: name, action, hint });
    return declared;
}
export const codesMade = () => [...made.keys()];
/** A code is one that code() made: the one registry of the process knows each. */
export const isCode = (value) => codesMade().some(declared => declared === value);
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
    #name;
    #action;
    #hint;
    constructor(name, action, hint) {
        this.#name = name;
        this.#action = action;
        this.#hint = hint;
    }
    at(path, message) {
        if (typeof message !== 'string')
            return this.#unsaid();
        if (isPath(path))
            return new Issue(this.#name, path, this.#partsOf(message));
        if (typeof path === 'string')
            return new Issue(this.#name, [path], this.#partsOf(message));
        return atRoot(this.issue(message), path);
    }
    issue(message) {
        if (typeof message !== 'string')
            return this.#unsaid();
        return new Issue(this.#name, undefined, this.#partsOf(message));
    }
    #partsOf(message) {
        return { action: this.#action, message, hint: this.#hint };
    }
    // The DECLARATION of core/issues.ts, which code.ts cannot import: issues.ts calls code() as it
    // loads. It stands at no place, even for at(place): it speaks of the tool's declaration, not of
    // the input.
    #unsaid() {
        const { action, hint } = DECLARATION_FACTS;
        const message = `the code ${this.#name} raised an issue without a message`;
        return new Issue(DECLARATION_FACTS.code, undefined, { action, message, hint });
    }
}

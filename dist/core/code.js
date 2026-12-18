import { atRoot, Issue, partsOf } from "./issue.js";
/** The one registry of the process, which code() fills and nothing empties. */
const made = [];
export function code(name, action, hint) {
    const declared = new Declared(name, action, hint);
    made.push(declared);
    return declared;
}
export const codesMade = () => made;
/** A code is one that code() made: the one registry of the process knows each. */
export const isCode = (value) => made.some(declared => declared === value);
/** An issue without a message repeats the hint of its code, so one issue tells all three. */
export function factsOf(declared) {
    const issue = declared.issue();
    const { action, hint } = partsOf(issue);
    return { code: issue.code, action, hint };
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
        if (isPath(path))
            return new Issue(this.#name, path, this.#partsOf(message));
        if (typeof path === 'string')
            return new Issue(this.#name, [path], this.#partsOf(message));
        return atRoot(this.issue(message), path);
    }
    issue(message) {
        return new Issue(this.#name, undefined, this.#partsOf(message));
    }
    // Without a message, the issue repeats the hint of its code.
    #partsOf(message = this.#hint) {
        return { action: this.#action, message, hint: this.#hint };
    }
}

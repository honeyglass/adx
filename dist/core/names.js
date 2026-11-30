/**
 * The forms of the names a tool gives, which adx writes into paths, command lines and answers.
 *
 * nameIssue: a DECLARATION issue for a name without the form of its kind.
 *
 * Each form is an allow-list (decision 90), so a sign it does not name, such as `/`, `.`, `;`
 * or a space, never reaches a path or a command line, whatever the author wrote; only the person
 * widens one. A tool name has the form of a skill name (82), a root, a stored kind and a program
 * the form of a key (63), a variable the form a shell gives one, and a version that of a token of RFC 9110,
 * since every request names it in `user-agent` (99).
 *
 * @example const issue = nameIssue('root', root.name);
 */
import { declaration } from "./codes.js";
/** Each form, what its name is called, and the words that say the form. */
const FORMS = {
    tool: {
        form: /^[a-z0-9][a-z0-9-]{0,63}$/,
        called: 'the tool name',
        says: 'name of lowercase letters, digits and -, of at most 64 characters',
    },
    root: {
        form: /^[A-Za-z0-9][A-Za-z0-9-]*$/,
        called: 'the root',
        says: 'name of letters, digits and -, not first',
    },
    kind: {
        form: /^[A-Za-z0-9][A-Za-z0-9-]*$/,
        called: 'the stored kind',
        says: 'name of letters, digits and -, not first',
    },
    program: {
        form: /^[A-Za-z0-9][A-Za-z0-9-]*$/,
        called: 'the program',
        says: 'name of letters, digits and -, not first',
    },
    code: {
        form: /^[A-Z][A-Z0-9_]*$/,
        called: 'the code',
        says: 'name of capital letters, digits and _, from a letter on',
    },
    // A token of RFC 9110 section 5.6.2, the form 10.1.5 gives `user-agent`, where it ends up.
    version: {
        form: /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/,
        called: 'the version',
        says: "token of RFC 9110: letters, digits and !#$%&'*+-.^_`|~",
    },
    variable: {
        form: /^[A-Za-z_][A-Za-z0-9_]*$/,
        called: 'the variable',
        says: 'name of letters, digits and _, not a digit first',
    },
};
/** @returns a DECLARATION issue for a name without the form of its kind, else undefined */
export function nameIssue(kind, name) {
    const { form, called, says } = FORMS[kind];
    if (form.test(name))
        return undefined;
    return declaration.issue(`${called} ${JSON.stringify(name)} is no ${says}`);
}

/**
 * Steps after a command or a code, given where the tool is put together, for a step that crosses
 * directories.
 *
 * After, after: the steps that follow one command or each command of a list, or every issue of
 * one code or of each code of a list.
 * followsOf: the commands or the codes an after follows, and its function, for the tool.
 *
 * Nothing is checked when after() is called: the call checks that the tool lists each command,
 * and the start each step after a code.
 *
 * @example tool({ ..., next: [after(whoami, () => [tickets.step()]), after(frozen, () => [envs.step()])] });
 */
import { codesMade, factsOf } from '#core';
const followed = new WeakMap();
/** @returns the commands or the codes and the function of an after, or undefined for any other value */
export const followsOf = (value) => followed.get(value);
export function after(values, next) {
    const made = new Following();
    followed.set(made, { ...followedBy(Array.isArray(values) ? values : [values]), next });
    return made;
}
// A list mixes no code with a command: one value that is no code makes each a command, and the
// tool refuses each that it does not list.
function followedBy(values) {
    if (values.every(isCode))
        return { commands: [], codes: values.map(made => factsOf(made).code) };
    return { commands: values, codes: [] };
}
const isCode = (value) => codesMade().some(made => made === value);
class Following {
}

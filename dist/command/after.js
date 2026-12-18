/**
 * Steps after a command or a code, given where the tool is put together, for a step that crosses
 * directories.
 *
 * After, after: the steps that follow one command or each command of a list, or every issue of
 * one code or of each code of a list.
 * followsOf: the commands or the codes an after follows, and its function, for the tool.
 * aftersMade: every after after() made in the process, in the order it made them.
 * stepsOfAfter: the steps its function answers, or the DECLARATION issue of one that answers no
 * list.
 *
 * Nothing is checked when after() is called: the call checks that the tool lists each command
 * and each after of its own, and the start each step after a code. Each after() registers its
 * after in the one registry of the process, as code() registers its code, so the call sees an
 * after that no `next` lists.
 *
 * @example tool({ ..., next: [after(whoami, () => [tickets.step()]), after(frozen, () => [envs.step()])] });
 */
import { declaration, factsOf, isCode } from '#core';
import { runnerOf } from "./command.js";
const followed = new WeakMap();
/**
 * @returns the commands or the codes and the function of an after, or undefined for any other
 * value
 */
export const followsOf = (value) => followed.get(value);
/** The one registry of the process, which after() fills and nothing empties. */
const made = [];
/** Every after after() made in the process, in the order it made them; nothing empties it. */
export const aftersMade = () => made;
/**
 * The one check of what the function of an after answers, for the start and for the call: a
 * function given where the types do not look may answer one step alone. Each step of the list is
 * checked where it is written.
 *
 * @param follows - the commands or the codes of an after, and its function
 * @param tool - the name of the tool, which names a command the after follows
 * @param ran - the result and the input of the command it follows; nothing for a code
 * @returns the steps, or the DECLARATION issue of a function that answers no list
 */
export function stepsOfAfter(follows, tool, ran = { result: undefined, input: undefined }) {
    const steps = follows.next(ran.result, ran.input);
    if (Array.isArray(steps))
        return steps;
    return declaration.issue(`${aboutOf(follows, tool)} answers no list of steps`);
}
// An after is named by the first code or command it follows, as each of its messages names it.
function aboutOf({ commands: [command], codes: [code] }, tool) {
    if (code !== undefined)
        return `the after for ${code}`;
    const words = command === undefined ? undefined : runnerOf(command)?.name;
    return words === undefined ? 'an after' : `an after for ${tool} ${words}`;
}
export function after(values, next) {
    const following = new Following();
    followed.set(following, { ...followedBy(Array.isArray(values) ? values : [values]), next });
    made.push(following);
    return following;
}
// A list mixes no code with a command: one value that is no code makes each a command, and the
// tool refuses each that it does not list.
function followedBy(values) {
    if (values.every(isCode))
        return { commands: [], codes: values.map(declared => factsOf(declared).code) };
    return { commands: values, codes: [] };
}
class Following {
}

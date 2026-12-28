import { declaration, factsOf, isArray, isCode } from '#core';
import { runnerOf } from "./command.js";
const followed = new WeakMap();
export const followsOf = (value) => followed.get(value);
const made = [];
export const aftersMade = () => made;
export function stepsOfAfter(follows, tool, ran = { result: undefined, input: undefined }) {
    const steps = follows.next(ran.result, ran.input);
    if (isArray(steps))
        return steps;
    return declaration.issue(`${aboutOf(follows, tool)} answers no list of steps`);
}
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
function followedBy(values) {
    if (values.every(isCode))
        return { commands: [], codes: values.map(declared => factsOf(declared).code) };
    return { commands: values, codes: [] };
}
class Following {
}

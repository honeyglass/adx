/**
 * A command as a value: what read(), list() and effect() return, and a tool lists in its table.
 *
 * Entry: a command as the command table sees it; only the global input it was made for counts.
 * Command, ListCommand: a command and a list as values.
 * CommandValue, ListValue: the value, with the words that call it, its steps, and invoke, which
 * writes each step as a line.
 * AnyCommand, RealOf, InputOf, GlobalOf: any command, and what its real run answers and takes.
 * runnerOf: the runner behind a value of the table, for the tool; undefined for a group.
 *
 * A command carries only the members of the Command interface; what runs a call stays in a table
 * beside it, so the tool reaches it and an author does not. Its type is that interface, so a type
 * of the class, such as its private runner, never shows in the API.
 *
 * @example const answer = await greet.invoke({ name: 'Ada' });
 */
import { $try } from '@honeyglass/utils/ts';
import { answerOfError, builtFor, commandStep, personStep, realRun, writtenAnswer } from '#core';
import { lineStep } from "./line.js";
import { Runner } from "./runner.js";
const runners = new WeakMap();
/** @returns the runner of a command, or undefined for a group or any other value */
export const runnerOf = (entry) => runners.get(entry);
/** The value read() and effect() make; its runner stays in the table beside it. */
export class CommandValue {
    #runner;
    constructor(kind, spec, global) {
        this.#runner = new Runner(kind, spec, global);
        runners.set(this, this.#runner);
    }
    /** The words that call the command, such as `ticket list`. The tool that lists it sets them. */
    get name() {
        return this.#runner.name;
    }
    /** A field the step gives a value is not one it can list, so `.lists` of it does not compile. */
    step(input) {
        return commandStep(this.#runner, { ...input });
    }
    async invoke(input, samples = {}) {
        const [tool] = this.#runner.call ?? [];
        const write = tool === undefined ? personStep : step => lineStep(step, tool);
        const { data, error } = await $try(() => this.#runner.through(input, samples, write));
        return error === null ? data.answer : writtenAnswer(answerOfError(error), write).answer;
    }
}
export class ListValue extends CommandValue {
    item;
    constructor(spec, global) {
        super('list', spec, global);
        this.item = spec.item;
    }
}

import { $try } from '@honeyglass/utils/ts';
import { answerOfError, builtFor, commandStep, personStep, realRun, writtenAnswer } from '#core';
import { lineStep } from "./line.js";
import { Runner } from "./runner.js";
const runners = new WeakMap();
export const runnerOf = (entry) => runners.get(entry);
export class CommandValue {
    #runner;
    constructor(kind, spec, global) {
        this.#runner = new Runner(kind, spec, global);
        runners.set(this, this.#runner);
    }
    get name() {
        return this.#runner.name;
    }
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

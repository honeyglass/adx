import { CommandValue, ListValue } from "./command.js";
export class Makers {
    #global;
    constructor(global) {
        this.#global = global;
    }
    read = (spec) => new CommandValue('read', spec, this.#global);
    list = (spec) => new ListValue(spec, this.#global);
    effect = (spec) => new CommandValue('effect', spec, this.#global);
}
const plain = new Makers(undefined);
export const read = plain.read;
export const list = plain.list;
export const effect = plain.effect;

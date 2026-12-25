import { Makers } from "./kinds.js";
export class Shares extends Makers {
    input;
    constructor(input, values, example) {
        super({ input, values, example });
        this.input = input;
    }
}
export function global(spec) {
    return new Shares(spec.input, spec.values ?? {}, spec.example);
}

import { linkedDir } from '#core';
import { made } from "./declared.js";
import { besideOf, ran } from "./program.run.js";
export function program(name, spec) {
    const runnable = new Runnable();
    made(runnable, name, spec);
    return runnable;
}
class Runnable {
    run(options) {
        return ran(this, options);
    }
    dir(path) {
        return linkedDir({
            readOnly: () => true,
            ofProgram: true,
            directory: at => besideOf(this, path, at),
        });
    }
}

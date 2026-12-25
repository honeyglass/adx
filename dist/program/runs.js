import { declaration, entered, kitMark, MOCKS_ONLY_VARIABLE, noProgramLead, refusedWith, UNKNOWN_STATE, valueOf, } from '#core';
import { declaredOf, setupIssuesOf } from "./declared.js";
export class Runs {
    around;
    #tool;
    #fields;
    constructor(tool, around, fields) {
        this.#tool = tool;
        this.around = around;
        this.#fields = fields;
    }
    run(work) {
        return entered(this.around.scope, Runs, this, work);
    }
    listed(program) {
        const declared = declaredOf(program);
        if (declared === undefined || this.#tool.programs.includes(program) === false) {
            const name = declared?.name ?? 'that no program() made';
            throw bug(`a run goes to the program ${name}, and ${this.#tool.name} does not list it`);
        }
        // Checked again at the run: a call of the test kit's invoke skips the start checks.
        const [wrong, ...more] = setupIssuesOf(program);
        if (wrong !== undefined)
            throw refusedWith([wrong, ...more], UNKNOWN_STATE);
        return declared;
    }
    standsAt(at, name) {
        if (typeof at === 'string' && this.#fields.includes(at))
            return at;
        const said = typeof at === 'string' ? at : `of a ${typeof at}`;
        throw bug(`a run of ${name} stands at the field ${said}, which is no field of the command`);
    }
    wayOf(program, name) {
        const { mocks, real, env } = this.around;
        if (mocks === undefined)
            return (env[MOCKS_ONLY_VARIABLE] ?? '') === '' ? 'real' : 'served';
        const mock = mocks.find((made) => 'program' in made && made.program === program);
        if (mock !== undefined)
            return { mock };
        if (real?.includes(program) === true)
            return 'real';
        throw this.closed(name);
    }
    closed(name) {
        const token = this.around.env[MOCKS_ONLY_VARIABLE] ?? '';
        const mark = token === '' ? '' : kitMark(token);
        return bug(`${noProgramLead(name)}, and the test kit runs only its mocks: add a mock of ${name} to the samples${mark}`);
    }
}
export function runsNow() {
    const runs = valueOf(Runs);
    if (runs instanceof Runs)
        return runs;
    throw bug('a program was used while no call of its tool ran');
}
export const bug = (message) => refusedWith([declaration.issue(message)], UNKNOWN_STATE);

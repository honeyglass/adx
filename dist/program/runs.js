/**
 * The programs of one call: which a tool lists, and what starts when one of them runs.
 *
 * Runs, runsNow: the programs of a call, and those of the call that runs now.
 * Way: what a run starts: the program itself, a mock of the test, or a mock the kit serves.
 *
 * A handler runs a program through a value it imported, with no call at hand, so a call keeps its
 * runs among its values. A run goes only to a program its tool lists, and stands at a top field of
 * the command that runs.
 *
 * Under the test kit a program is closed as the network is: only its mock runs. The kit is a call
 * with mocks, as run(), invoke() and conformance make it, where the mock answers in the process and
 * a test may name the programs that really run, or a program whose ADX_MOCKS_ONLY holds the kit's
 * token, which reads its mocks from the origins the kit serves. A program with no mock is refused
 * with the kit's mark, so the kit tells the refusal from one a program prints itself.
 *
 * @example return new Runs(shell, around, fields).run(work);
 */
import { declaration, entered, kitMark, MOCKS_ONLY_VARIABLE, noProgramLead, refusedWith, UNKNOWN_STATE, valueOf, } from '#core';
import { declaredOf, setupIssuesOf } from "./declared.js";
export class Runs {
    around;
    #tool;
    /** The top fields of the command that runs, where a run may stand. */
    #fields;
    constructor(tool, around, fields) {
        this.#tool = tool;
        this.around = around;
        this.#fields = fields;
    }
    run(work) {
        return entered(this.around.scope, Runs, this, work);
    }
    /**
     * The declaration is checked here too, where it is used: a call of the kit's invoke() skips
     * the start checks.
     *
     * @returns what the program is
     * @throws a bug refusal, DECLARATION, for a program the tool does not list, or one whose
     * declaration lacks a part
     */
    listed(program) {
        const declared = declaredOf(program);
        if (declared === undefined || this.#tool.programs.includes(program) === false) {
            const name = declared?.name ?? 'that no program() made';
            throw bug(`a run goes to the program ${name}, and ${this.#tool.name} does not list it`);
        }
        const [wrong, ...more] = setupIssuesOf(program);
        if (wrong !== undefined)
            throw refusedWith([wrong, ...more], UNKNOWN_STATE);
        return declared;
    }
    /**
     * An allow-list: the top fields of the command that runs.
     *
     * @throws a bug refusal, DECLARATION, for any other name
     */
    standsAt(at, name) {
        if (typeof at === 'string' && this.#fields.includes(at))
            return at;
        const said = typeof at === 'string' ? at : `of a ${typeof at}`;
        throw bug(`a run of ${name} stands at the field ${said}, which is no field of the command`);
    }
    /**
     * The one check of the kit's programs: in the process only a mock runs, or a program the test
     * names; a program the kit runs reads its mock from the kit; outside the kit, the program.
     *
     * @throws a bug refusal, DECLARATION with the kit's mark, for a program closed in a test
     */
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
    /** @returns the refusal of a program the kit keeps closed, since no mock stands for it */
    closed(name) {
        const token = this.around.env[MOCKS_ONLY_VARIABLE] ?? '';
        const mark = token === '' ? '' : kitMark(token);
        return bug(`${noProgramLead(name)}, and the test kit runs only its mocks: add a mock of ${name} to the samples${mark}`);
    }
}
/** @throws a bug refusal, DECLARATION, for a program used while no call of its tool runs */
export function runsNow() {
    const runs = valueOf(Runs);
    if (runs instanceof Runs)
        return runs;
    throw bug('a program was used while no call of its tool ran');
}
/** A mistake of the tool: the call stops, and what it changed before is not known. */
export const bug = (message) => refusedWith([declaration.issue(message)], UNKNOWN_STATE);

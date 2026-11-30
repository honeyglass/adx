import type { Program, ProgramFake, Surroundings } from '../core/index.ts';
import type { Declared } from './declared.ts';
type Named = {
    name: string;
    programs: readonly Program[];
};
export type Way = 'real' | 'served' | {
    fake: ProgramFake;
};
export declare class Runs {
    #private;
    readonly around: Surroundings;
    constructor(tool: Named, around: Surroundings, fields: readonly string[]);
    run<T>(work: () => Promise<T>): Promise<T>;
    /**
     * The declaration is checked here too, where it is used: a call of the kit's invoke() skips
     * the start checks.
     *
     * @returns what the program is
     * @throws a bug refusal, DECLARATION, for a program the tool does not list, or one whose
     * declaration lacks a part
     */
    listed(program: Program): Declared;
    /**
     * An allow-list (decision 93): the top fields of the command that runs.
     *
     * @throws a bug refusal, DECLARATION, for any other name
     */
    standsAt(at: unknown, name: string): string;
    /**
     * The one check of the kit's programs: in the process only a fake runs, or a program the test
     * names; a program the kit runs reads its fake from the kit; outside the kit, the program.
     *
     * @throws a bug refusal, DECLARATION with the kit's mark, for a program closed in a test
     */
    wayOf(program: Program, name: string): Way;
    /** @returns the refusal of a program the kit keeps closed, since no fake stands for it */
    closed(name: string): import("../core/refused.ts").Refused<never>;
}
/** @throws a bug refusal, DECLARATION, for a program used while no call of its tool runs */
export declare function runsNow(): Runs;
/** A mistake of the tool: the call stops, and what it changed before is not known. */
export declare const bug: (message: string) => import("../core/refused.ts").Refused<never>;
export {};

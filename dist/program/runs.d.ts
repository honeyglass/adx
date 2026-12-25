import type { Program, ProgramMock, Surroundings } from '#core';
import type { Declared } from './declared.ts';
type Named = {
    name: string;
    programs: readonly Program[];
};
export type Way = 'real' | 'served' | {
    mock: ProgramMock;
};
export declare class Runs {
    #private;
    readonly around: Surroundings;
    constructor(tool: Named, around: Surroundings, fields: readonly string[]);
    run<Returned>(work: () => Promise<Returned>): Promise<Returned>;
    listed(program: Program): Declared;
    standsAt(at: unknown, name: string): string;
    wayOf(program: Program, name: string): Way;
    closed(name: string): import("#core").Refused<never>;
}
export declare function runsNow(): Runs;
export declare const bug: (message: string) => import("#core").Refused<never>;
export {};

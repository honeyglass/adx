import type { InsideKeys, Play, Program, ProgramMock } from '#core';
export interface Exit {
    readonly code: number;
}
export type Leaves = Readonly<Record<string, Uint8Array>>;
export declare function exit(code: number, stderr?: string): Exit;
export declare function mock<const Entries extends Leaves>(program: Program, stood: (Entries & InsideKeys<Entries>) | Exit | 'missing' | 'timeout'): ProgramMock;
export declare function standing(program: Program, stood: unknown): ProgramMock;
export declare function heard(made: ProgramMock, hear: (run: string) => void): ProgramMock;
export declare const hearerOf: (made: ProgramMock) => ((run: string) => void) | undefined;
export declare function playOf(made: ProgramMock): Play | 'missing' | undefined;

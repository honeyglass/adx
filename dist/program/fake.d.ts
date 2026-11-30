/**
 * A fake of a program in a test: what stands in for the program when adx plays it (decision 106).
 *
 * Exit, exit: a run that ends with an exit code and a text.
 * Leaves, fake, standing: the files a fake leaves, the fake of one program, and the same for
 * the test kit.
 * heard, hearerOf: a fake that tells the test kit each run it answers, and who hears a fake.
 * playOf: what a fake plays in place of the start, as the port takes it.
 *
 * A fake is data: the files the program leaves, by their place in the folder of the run, or one
 * of the three ways a run fails. Nothing is checked when a fake is made: a test makes it before
 * the call runs, and the run reads it.
 *
 * @example const converted = fake(soffice, { 'cv.pdf': PDF });
 */
import type { InsideKeys, Play, Program, ProgramFake } from '../core/index.ts';
export interface Exit {
    readonly code: number;
}
/**
 * The files a program leaves, each as bytes by its place in the folder of the run. A key that is
 * a literal and names no place there does not compile, as a key of `put`.
 */
export type Leaves = Readonly<Record<string, Uint8Array>>;
/** A run that ended with the code, a whole number from 0 to 255, and wrote the text as its error output. */
export declare function exit(code: number, text?: string): Exit;
export declare function fake<const L extends Leaves>(program: Program, stood: (L & InsideKeys<L>) | Exit | 'missing' | 'timeout'): ProgramFake;
/**
 * The fake of a program, for the test kit, whose own fake() takes a remote too. What it stands
 * for is kept as given and read when a run asks.
 */
export declare function standing(program: Program, stood: unknown): ProgramFake;
/**
 * @param made - a fake of a program that a test made
 * @param hear - gets each run the fake answers, as one command line
 * @returns a fake of the same program that stands for the same
 */
export declare function heard(made: ProgramFake, hear: (run: string) => void): ProgramFake;
/** @returns who hears the runs of the fake, or undefined */
export declare const hearerOf: (made: ProgramFake) => ((run: string) => void) | undefined;
/**
 * @param made - the fake of the program that runs
 * @returns what the port plays, `missing` for a program at none of its paths, or undefined for
 * a fake that stands for nothing a fake may: a value fake() did not make, or one that is
 * neither files as bytes, an exit() of an exit code, 'missing' nor 'timeout'
 */
export declare function playOf(made: ProgramFake): Play | 'missing' | undefined;

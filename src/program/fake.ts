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
import { EXIT_MAX } from './limits.ts';

export interface Exit {
  readonly code: number;
}

/**
 * The files a program leaves, each as bytes by its place in the folder of the run. A key that is
 * a literal and names no place there does not compile, as a key of `put`.
 */
export type Leaves = Readonly<Record<string, Uint8Array>>;

const exits = new WeakMap<object, string>();
const stands = new WeakMap<ProgramFake, unknown>();
const hearers = new WeakMap<ProgramFake, (run: string) => void>();

/** A run that ended with the code, a whole number from 0 to 255, and wrote the text as its error output. */
export function exit(code: number, text = ''): Exit {
  const made = { code };
  exits.set(made, text);
  return made;
}

export function fake<const L extends Leaves>(
  program: Program,
  stood: (L & InsideKeys<L>) | Exit | 'missing' | 'timeout',
): ProgramFake {
  return standing(program, stood);
}

/**
 * The fake of a program, for the test kit, whose own fake() takes a remote too. What it stands
 * for is kept as given and read when a run asks.
 */
export function standing(program: Program, stood: unknown): ProgramFake {
  const made = { program };
  stands.set(made, stood);
  return made;
}

/**
 * @param made - a fake of a program that a test made
 * @param hear - gets each run the fake answers, as one command line
 * @returns a fake of the same program that stands for the same
 */
export function heard(made: ProgramFake, hear: (run: string) => void): ProgramFake {
  const copy = { program: made.program };
  stands.set(copy, stands.get(made));
  hearers.set(copy, hear);
  return copy;
}

/** @returns who hears the runs of the fake, or undefined */
export const hearerOf = (made: ProgramFake) => hearers.get(made);

/**
 * @param made - the fake of the program that runs
 * @returns what the port plays, `missing` for a program at none of its paths, or undefined for
 * a fake that stands for nothing a fake may: a value fake() did not make, or one that is
 * neither files as bytes, an exit() of an exit code, 'missing' nor 'timeout'
 */
export function playOf(made: ProgramFake): Play | 'missing' | undefined {
  const stood = stands.get(made);
  if (stood === 'missing') return 'missing';
  if (stood === 'timeout') return { late: true };
  if (typeof stood !== 'object' || stood === null) return undefined;
  const said = exits.get(stood);
  if (said !== undefined) {
    return 'code' in stood && isExitCode(stood.code) ? { exit: stood.code, said } : undefined;
  }
  const leaves = Object.entries(stood);
  if (leaves.every((entry): entry is [string, Uint8Array] => entry[1] instanceof Uint8Array)) {
    return { leaves: leaves.map(([rel, bytes]) => ({ rel, bytes })) };
  }
  return undefined;
}

/** An allow-list: the exit codes a process ends with, whole numbers from 0 to EXIT_MAX. */
const isExitCode = (code: unknown): code is number =>
  typeof code === 'number' && Number.isInteger(code) && code >= 0 && code <= EXIT_MAX;

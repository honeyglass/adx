/**
 * A mock of a program in a test: what stands in for the program when adx plays it.
 *
 * Exit, exit: a run that ends with an exit code and what it wrote to stderr.
 * Leaves, mock, standing: the files a mock leaves, the mock of one program, and the same for
 * the test kit.
 * heard, hearerOf: a mock that tells the test kit each run it answers, and who hears a mock.
 * playOf: what a mock plays in place of the start, as the port takes it.
 *
 * A mock is data: the files the program leaves, by their place in the directory of the run, or one
 * of the three ways a run fails. Nothing is checked when a mock is made: a test makes it before
 * the call runs, and the run reads it.
 *
 * @example const converted = mock(soffice, { 'cv.pdf': PDF });
 */
import type { InsideKeys, Play, Program, ProgramMock } from '#core';
import { EXIT_MAX } from './limits.ts';

export interface Exit {
  readonly code: number;
}

/**
 * The files a program leaves, each as bytes by its place in the directory of the run. A key that is
 * a literal and names no place there does not compile, as a key of `inputs`.
 */
export type Leaves = Readonly<Record<string, Uint8Array>>;

const exits = new WeakMap<object, string>();
const stands = new WeakMap<ProgramMock, unknown>();
const hearers = new WeakMap<ProgramMock, (run: string) => void>();

/** A run that ended with the code, a whole number from 0 to 255, and wrote stderr. */
export function exit(code: number, stderr = ''): Exit {
  const made = { code };
  exits.set(made, stderr);
  return made;
}

export function mock<const Entries extends Leaves>(
  program: Program,
  stood: (Entries & InsideKeys<Entries>) | Exit | 'missing' | 'timeout',
): ProgramMock {
  return standing(program, stood);
}

/**
 * The mock of a program, for the test kit, whose own mock() takes a remote too. What it stands
 * for is kept as given and read when a run asks.
 */
export function standing(program: Program, stood: unknown): ProgramMock {
  const made = { program };
  stands.set(made, stood);
  return made;
}

/**
 * @param made - a mock of a program that a test made
 * @param hear - gets each run the mock answers, as one command line
 * @returns a mock of the same program that stands for the same
 */
export function heard(made: ProgramMock, hear: (run: string) => void): ProgramMock {
  const copy = { program: made.program };
  stands.set(copy, stands.get(made));
  hearers.set(copy, hear);
  return copy;
}

/** @returns who hears the runs of the mock, or undefined */
export const hearerOf = (made: ProgramMock) => hearers.get(made);

/**
 * @param made - the mock of the program that runs
 * @returns what the port plays, `missing` for a program at none of its paths, or undefined for
 * a mock that stands for nothing a mock may: a value mock() did not make, or one that is
 * neither files as bytes, an exit() of an exit code, 'missing' nor 'timeout'
 */
export function playOf(made: ProgramMock): Play | 'missing' | undefined {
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
    return { leaves: leaves.map(([path, bytes]) => ({ path, bytes })) };
  }
  return undefined;
}

/** An allow-list: the exit codes a process ends with, whole numbers from 0 to EXIT_MAX. */
const isExitCode = (code: unknown): code is number =>
  typeof code === 'number' && Number.isInteger(code) && code >= 0 && code <= EXIT_MAX;

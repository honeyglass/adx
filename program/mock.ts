import type { InsideKeys, Play, Program, ProgramMock } from '#core';
import { EXIT_MAX } from './limits.ts';

export interface Exit {
  readonly code: number;
}

export type Leaves = Readonly<Record<string, Uint8Array>>;

const exits = new WeakMap<object, string>();
const stands = new WeakMap<ProgramMock, unknown>();
const hearers = new WeakMap<ProgramMock, (run: string) => void>();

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

export function standing(program: Program, stood: unknown): ProgramMock {
  const made = { program };
  stands.set(made, stood);
  return made;
}

export function heard(made: ProgramMock, hear: (run: string) => void): ProgramMock {
  const copy = { program: made.program };
  stands.set(copy, stands.get(made));
  hearers.set(copy, hear);
  return copy;
}

export const hearerOf = (made: ProgramMock) => hearers.get(made);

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

const isExitCode = (code: unknown): code is number =>
  typeof code === 'number' && Number.isInteger(code) && code >= 0 && code <= EXIT_MAX;

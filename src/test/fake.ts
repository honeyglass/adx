/**
 * The mock of a test: of a remote, or of a program a tool declares.
 *
 * mock: one word for both, as the samples hold both in one list.
 *
 * A mock of a remote is a table of routes, one of a program the files it leaves or one of the
 * three ways a run fails. Which one a call makes is told by what it stands for: a value
 * program() made is a program, any other a remote. Each call answers the form of `Mock` it made,
 * so what takes the mock of a remote takes it as it comes.
 *
 * @example const mocks = [mock(api, routes), mock(soffice, { 'cv.pdf': PDF })];
 */
import type { InsideKeys, Mock, Program, Remote } from '../core/index.ts';
import { isProgram, standing } from '../program/index.ts';
import type { Exit, Leaves } from '../program/index.ts';
import { routed } from '../remote/index.ts';
import type { Json, Reply } from '../remote/index.ts';

/** Routes by the method and the path below the address of the remote, such as `GET /tickets`. */
export function mock(
  remote: Remote<false>,
  routes: Record<string, Json | Reply>,
): { readonly remote: Remote };
/** Routes of a public remote by the whole address; a text answers as itself, bytes as bytes. */
export function mock(
  remote: Remote<true>,
  routes: Record<string, string | Uint8Array | Reply>,
): { readonly remote: Remote };
/**
 * The files the program leaves, by their place in the directory of the run, or how its run fails.
 * A key that names no place inside the directory does not compile, as a key of `inputs`.
 */
export function mock<const L extends Leaves>(
  program: Program,
  leaves: (L & InsideKeys<L>) | Exit | 'missing' | 'timeout',
): { readonly program: Program };
export function mock(of: Remote | Program, stands: unknown): Mock {
  return isProgram(of) ? standing(of, stands) : routed(of, stands);
}

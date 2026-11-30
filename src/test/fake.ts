/**
 * The fake of a test: of a remote, or of a program a tool declares.
 *
 * fake: one word for both, as the samples hold both in one list (decision 106).
 *
 * A fake of a remote is a table of routes, one of a program the files it leaves or one of the
 * three ways a run fails. Which one a call makes is told by what it stands for: a value
 * program() made is a program, any other a remote. Each call answers the form of `Fake` it made,
 * so what takes the fake of a remote takes it as it comes.
 *
 * @example const fakes = [fake(api, routes), fake(soffice, { 'cv.pdf': PDF })];
 */
import type { Fake, InsideKeys, Program, Remote } from '../core/index.ts';
import { isProgram, standing } from '../program/index.ts';
import type { Exit, Leaves } from '../program/index.ts';
import { routed } from '../remote/index.ts';
import type { Json, Reply } from '../remote/index.ts';

/** Routes by the method and the path below the address of the remote, such as `GET /tickets`. */
export function fake(
  remote: Remote<false>,
  routes: Record<string, Json | Reply>,
): { readonly remote: Remote };
/** Routes of a public remote by the whole address; a text answers as itself, bytes as bytes. */
export function fake(
  remote: Remote<true>,
  routes: Record<string, string | Uint8Array | Reply>,
): { readonly remote: Remote };
/**
 * The files the program leaves, by their place in the folder of the run, or how its run fails.
 * A key that names no place inside the folder does not compile, as a key of `put`.
 */
export function fake<const L extends Leaves>(
  program: Program,
  leaves: (L & InsideKeys<L>) | Exit | 'missing' | 'timeout',
): { readonly program: Program };
export function fake(of: Remote | Program, stands: unknown): Fake {
  return isProgram(of) ? standing(of, stands) : routed(of, stands);
}

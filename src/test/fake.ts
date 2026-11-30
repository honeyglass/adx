/**
 * The fake of a test: of a remote, or of a program a tool declares.
 *
 * fake: one word for both, as the samples hold both in one list (decision 106).
 *
 * A fake of a remote is a table of routes, one of a program the files it leaves or one of the
 * three ways a run fails. Which one a call makes is told by what it stands for: a value
 * program() made is a program, any other a remote.
 *
 * @example const fakes = [fake(api, routes), fake(soffice, { 'cv.pdf': PDF })];
 */
import type { Fake, Program, Remote } from '../core/index.ts';
import { isProgram, standing } from '../program/index.ts';
import type { Stood } from '../program/index.ts';
import { routed } from '../remote/index.ts';
import type { Json, Reply } from '../remote/index.ts';

/** Routes by the method and the path below the address of the remote, such as `GET /tickets`. */
export function fake(remote: Remote<false>, routes: Record<string, Json | Reply>): Fake;
/** Routes of a public remote by the whole address; a text answers as itself, bytes as bytes. */
export function fake(
  remote: Remote<true>,
  routes: Record<string, string | Uint8Array | Reply>,
): Fake;
/** The files the program leaves, by their place in the folder of the run, or how its run fails. */
export function fake(program: Program, leaves: Stood): Fake;
export function fake(of: Remote | Program, stands: unknown): Fake {
  return isProgram(of) ? standing(of, stands) : routed(of, stands);
}

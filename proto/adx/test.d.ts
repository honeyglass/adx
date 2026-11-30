// Type-only prototype of @honeyglass/adx/test of adx v2.
import type { TestContext } from 'node:test';
import type { Fake, Program, Remote, Tool } from './index.js';
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export interface Reply {
  readonly status: number;
}
/** An answer with a status, and headers such as the `location` of a redirect, named in any case. */
export function reply(
  status: number,
  body?: Json,
  headers?: Readonly<Record<string, string>>,
): Reply;
/**
 * Routes by the method and the path below the address of the remote, such as `GET /tickets`.
 * Each `fake` answers the form of `Fake` it made, that of a remote or that of a program.
 */
export function fake(
  remote: Remote<false>,
  routes: Record<string, Json | Reply>,
): { readonly remote: Remote };
/**
 * Routes of a public remote by the whole address, such as `GET https://jobs.example.com/1`. A
 * text answers as itself, bytes as bytes.
 */
export function fake(
  remote: Remote<true>,
  routes: Record<string, string | Uint8Array | Reply>,
): { readonly remote: Remote };
export interface Exit {
  readonly code: number;
}
/**
 * A run of a faked program that ended with the code, a whole number from 0 to 255, and wrote the
 * text as its error output.
 */
export function exit(code: number, text?: string): Exit;
type Dots = '.' | '..';
/** As in index.d.ts: a literal that names no place inside the folder of a run is `never`. */
type Inside<R extends string> = string extends R
  ? R
  : R extends
        | ''
        | `/${string}`
        | `${string}/`
        | `${string}//${string}`
        | `${string}\0${string}`
        | Dots
        | `${Dots}/${string}`
        | `${string}/${Dots}`
        | `${string}/${Dots}/${string}`
    ? never
    : R;
/** Each key that names no place inside the folder of the run makes its entry `never`. */
type InsideKeys<P> = {
  readonly [K in keyof P]: K extends string
    ? [Inside<K>] extends [never]
      ? never
      : unknown
    : unknown;
};
/**
 * The fake of a program: the files it leaves, as bytes by their place in the folder of the run,
 * or one of the three ways a run fails. adx plays the program: it makes the folder, writes
 * `put`, lays the files in place of the start and reads `take` back. A key that names no place
 * inside the folder does not compile, as a key of `put`.
 */
export function fake<const L extends Readonly<Record<string, Uint8Array>>>(
  program: Program,
  leaves: (L & InsideKeys<L>) | Exit | 'missing' | 'timeout',
): { readonly program: Program };
export interface Samples<N extends string = string> {
  fakes?: Fake[];
  env?: Record<string, string>;
  /**
   * One folder of files per root, by the root's name, copied into the folder of that root. A
   * root without one starts empty; a name that is no root of the tool does not compile, and is
   * refused at the start.
   */
  seed?: { readonly [K in N]?: string };
  /**
   * The repository's SKILL.md, relative to the test's working folder. Only the check "agent skill"
   * reads it, for a tool that names a `skill`.
   */
  skillFile?: string;
}
/** A tool `tool()` made; `N` names its roots, which a seed takes. */
export interface Checked<N extends string = string> extends Tool<N> {}
/** What `run` takes beside the samples: the three things a call gets from its surroundings. */
export interface RunOptions<N extends string = string> extends Samples<N> {
  /** The working directory of the call. Without it, a fresh scratch folder. */
  cwd?: string;
  /** The text the call reads from stdin, or `null` when nothing is piped in. Default `null`. */
  stdin?: string | null;
  /** Whether stdout is a terminal: `true` answers text, `false` JSON. Default `false`. */
  tty?: boolean;
  /**
   * The programs that really run in this call, for a check against the real program. Any other
   * program of the tool runs only as its fake.
   */
  programs?: Program[];
}
export interface Ran {
  readonly exit: 0 | 1 | 2;
  /** What the call wrote to stdout. */
  readonly out: string;
  /** What the call wrote to stderr. */
  readonly err: string;
}
/**
 * One call of the tool in the process of the test, from the arguments to the exit code. The data
 * folder is a fresh scratch folder with the seed copied in.
 */
export function run<N extends string>(
  tool: Checked<N>,
  argv: readonly string[],
  options?: RunOptions<NoInfer<N>>,
): Promise<Ran>;
/** One entry: a tool runs in-process, a command line runs as a real program. */
export function conformance<N extends string>(
  t: TestContext,
  target: Checked<N> | readonly string[],
  samples?: Samples<NoInfer<N>>,
): Promise<void>;

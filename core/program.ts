/**
 * A program a tool declares, and the port to the programs of the system, which program/ runs one
 * through.
 *
 * Program, Arg, RunDir, LinkedDir, Inside, Beside: a program a tool declares, one argument of a
 * run, a place inside the directory of a run, a directory a run links in, and the texts that name a
 * place inside that directory or a directory beside the program.
 * runDirAt, runPlaceOf: the value that stands for a place inside the directory of a run, and its place.
 * linkedDir, linkOf, Link: a directory a run may link in, and where it lies once the run asks.
 * RunPart, Laid, Play, RunCall: one part of an argument, one entry laid into the directory of a
 * run, what stands in for the start, and one whole run.
 * RunEnded, RunBroken, RunResult: a run that came to its end, one that did not, and either.
 * Programs: the port.
 *
 * The types stand in core/, since files/ makes the directory of a root a run links in, tool/ lists
 * the programs and program/ runs them. The directory of a run is made, filled, used and removed
 * behind the port, and its path never crosses it: an argument names a place inside by `inside`,
 * the adapter writes the path into the argument at the start, and what the program wrote comes
 * back with every path of the directory named relative to it. So no value above the port can hand
 * a handler a path. The two values a handler holds, a place and a linked directory, are frozen
 * objects without a member; what each stands for lies in a table of this file.
 *
 * @example const result = await around.programs.run({ args, inputs, output: 'cv.pdf', limit, env, ms, keep, play: { file } });
 */

/** Brands on the type level only, which no value has. */
declare const insideRun: unique symbol;
declare const linkedIn: unique symbol;

/** A place inside the directory of a run. It has no member: adx alone knows which place. */
export interface RunDir {
  readonly [insideRun]: true;
}

/** One argument, or one value of `env`: a text, or a list of parts that adx joins. */
export type Arg = string | readonly (string | RunDir)[];

/**
 * A directory a run links in, typed by whether its root only reads; a directory beside a program
 * counts as one that only reads. `out`: a directory of a root that only reads passes for either,
 * and one that may be either passes for neither.
 */
export interface LinkedDir<out ReadOnly extends boolean = boolean> {
  readonly [linkedIn]: ReadOnly;
}

type Dots = '.' | '..';

/**
 * A text that names a place inside the directory of a run: its parts between `/` are names, so
 * none is empty, `.` or `..`, and it holds no NUL. A literal that names none is `never`, so it
 * does not compile; a text that is no literal is checked where its path is built, at the run.
 */
export type Inside<R extends string> = string extends R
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

/** A text that names a directory beside a program: relative, `..` allowed, and without NUL. */
export type Beside<R extends string> = string extends R
  ? R
  : R extends '' | `/${string}` | `${string}\0${string}`
    ? never
    : R;

/** The files a run writes and the directories it links in, by their place in the directory. */
type Inputs = Readonly<Record<string, Uint8Array | LinkedDir<true>>>;

/** Each key that names no place inside the directory of the run makes its entry `never`. */
export type InsideKeys<P> = {
  readonly [K in keyof P]: K extends string
    ? [Inside<K>] extends [never]
      ? never
      : unknown
    : unknown;
};

export interface Program {
  /**
   * Runs the program in a fresh directory and answers the bytes of `output`. Every part is required:
   * `at` is the field of the call every refusal of the run stands at, `inputs` the files adx
   * writes and the directories it links in before the start, and only the variables of `env` reach
   * the program.
   */
  run<const T extends string, const P extends Inputs>(options: {
    at: string;
    args: readonly Arg[];
    inputs: P & InsideKeys<P>;
    output: T & Inside<T>;
    env: Readonly<Record<string, Arg>>;
  }): Promise<Uint8Array>;
  /** A directory beside the program, relative to the directory its file really lies in. */
  dir<const R extends string>(path: R & Beside<R>): LinkedDir<true>;
}

class Place implements RunDir {
  declare readonly [insideRun]: true;
}

/** `undefined` is the directory itself, which only `runDir()` without an argument names. */
const places = new WeakMap<object, string | undefined>();

/** @returns the value that stands for the place; nothing is checked until the run */
export function runDirAt(path: string | undefined): RunDir {
  const made = Object.freeze(new Place());
  places.set(made, path);
  return made;
}

/** @returns the place a value of runDirAt stands for, or `none` for any other value */
export const runPlaceOf = (value: unknown): { path: string | undefined } | 'none' =>
  typeof value === 'object' && value !== null && places.has(value)
    ? { path: places.get(value) }
    : 'none';

/**
 * `readOnly`: whether the root of the directory only reads, asked at the run. `ofProgram`: a
 * directory beside a program, which a mock of that program stands for. `directory`: where the directory
 * really lies, found at the run; it throws the refusal of a directory that is not there, at the
 * field of the run where the refusal names no place of its own.
 */
export type Link = {
  readonly readOnly: () => boolean;
  readonly ofProgram: boolean;
  readonly directory: (at: string) => string;
};

class Linked<R extends boolean> implements LinkedDir<R> {
  declare readonly [linkedIn]: R;
}

const links = new WeakMap<object, Link>();

/** @returns the value that stands for the directory; nothing is looked up until the run */
export function linkedDir<R extends boolean>(link: Link): LinkedDir<R> {
  const made = Object.freeze(new Linked<R>());
  links.set(made, link);
  return made;
}

/** @returns where a directory of linkedDir lies, or undefined for any other value */
export const linkOf = (value: unknown) =>
  typeof value === 'object' && value !== null ? links.get(value) : undefined;

/** A text, or a place inside the directory of the run, relative to it; `` is the directory itself. */
export type RunPart = string | { readonly inside: string };

/**
 * A file adx writes, a directory it links in, or an empty directory it makes, at a place inside the
 * directory of the run.
 */
export type Laid =
  | { readonly path: string; readonly bytes: Uint8Array }
  | { readonly path: string; readonly link: string }
  | { readonly path: string; readonly empty: true };

/**
 * The start of the program at `file`, or what a mock plays in its place: the files it leaves, the
 * exit code and text it ends with, or a run stopped after its time.
 */
export type Play =
  | { readonly file: string }
  | { readonly leaves: readonly { readonly path: string; readonly bytes: Uint8Array }[] }
  | { readonly exit: number; readonly said: string }
  | { readonly late: true };

/**
 * `limit` is the most bytes read back of `output`, `ms` the longest the program runs, `keep` the
 * most bytes kept of each of its streams. Each argument and each value of `env` is a list of
 * parts the adapter joins.
 */
export type RunCall = {
  readonly args: readonly (readonly RunPart[])[];
  readonly inputs: readonly Laid[];
  readonly output: string;
  readonly limit: number;
  readonly env: Readonly<Record<string, readonly RunPart[]>>;
  readonly ms: number;
  readonly keep: number;
  readonly play: Play;
};

/**
 * `output` is the bytes of the file at `output` of the call, `none` when no regular file stands
 * there inside the directory, `large` for one past the limit. `out` and `err` name each path of
 * the directory relative to it.
 */
export type RunEnded = {
  readonly exit: number | null;
  readonly signal: string | null;
  readonly late: boolean;
  readonly ms: number;
  readonly out: string;
  readonly err: string;
  readonly output: Uint8Array | 'none' | 'large';
};

/**
 * A run that did not come to its end. `unstarted`: the system did not start the program, with
 * the code of its error. `broken`: a step of adx the system refused, said by a place relative to
 * the directory where it has one, with the code of the error. `outside`: a place that is no place
 * inside the directory of the run. `below`: a place that lies below another place, `above`, so one
 * of the two would be a file and a directory at once. Both are of the call, or with `mock` of the
 * files a mock leaves; a file of a mock at a directory of `inputs` names that directory as both. `unfit`:
 * the temp directory of the system lies at a path adx does not write into an argument, since it
 * would not read the same inside a URL or an XML text. `original` is the error whole, for the
 * answer of a bug only, since it may hold the path of the directory.
 */
export type RunBroken =
  | { readonly unstarted: string; readonly original: object }
  | { readonly broken: string; readonly code: string; readonly original: object }
  | { readonly outside: string; readonly mock?: true }
  | { readonly below: string; readonly above: string; readonly mock?: true }
  | { readonly unfit: true };

export type RunResult = RunEnded | RunBroken;

export interface Programs {
  /** The first of the paths that is a regular file the system can run, links followed. */
  installed(paths: readonly string[]): string | undefined;
  /** The directory the file really lies in, every link followed. */
  directoryOf(file: string): string;
  /** One run in a fresh directory, which is removed on every way out. */
  run(call: RunCall): Promise<RunResult>;
}

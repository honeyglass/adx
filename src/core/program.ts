/**
 * A program a tool declares, and the port to the programs of the system, which program/ runs one
 * through.
 *
 * Program, Arg, RunDir, LinkedDir, Inside, Beside: a program a tool declares, one argument of a
 * run, a place inside the folder of a run, a folder a run links in, and the texts that name a
 * place inside that folder or a folder beside the program.
 * runDirAt, runPlaceOf: the value that stands for a place inside the folder of a run, and its place.
 * linkedDir, linkOf, Link: a folder a run may link in, and where it lies once the run asks.
 * RunPart, Laid, Play, RunCall: one part of an argument, one entry laid into the folder of a
 * run, what stands in for the start, and one whole run.
 * RunEnded, RunBroken, RunResult: a run that came to its end, one that did not, and either.
 * Programs: the port.
 *
 * The types stand in core/, since files/ makes the folder of a root a run links in, tool/ lists
 * the programs and program/ runs them. The folder of a run is made, filled, used and removed
 * behind the port, and its path never crosses it: an argument names a place inside by `inside`,
 * the adapter writes the path into the argument at the start, and what the program wrote comes
 * back with every path of the folder named relative to it. So no value above the port can hand
 * a handler a path. The two values a handler holds, a place and a linked folder, are frozen
 * objects without a member; what each stands for lies in a table of this file.
 *
 * @example const result = await around.programs.run({ args, put, take: 'cv.pdf', limit, env, ms, keep, play: { file } });
 */

/** Brands on the type level only, which no value has. */
declare const insideRun: unique symbol;
declare const linkedIn: unique symbol;

/** A place inside the folder of a run. It has no member: adx alone knows which place. */
export interface RunDir {
  readonly [insideRun]: true;
}

/** One argument, or one value of `env`: a text, or a list of parts that adx joins. */
export type Arg = string | readonly (string | RunDir)[];

/**
 * A folder a run links in, typed by whether its root only reads; a folder beside a program
 * counts as one that only reads. `out`: a folder of a root that only reads passes for either,
 * and one that may be either passes for neither.
 */
export interface LinkedDir<out ReadOnly extends boolean = boolean> {
  readonly [linkedIn]: ReadOnly;
}

type Dots = '.' | '..';

/**
 * A text that names a place inside the folder of a run: its parts between `/` are names, so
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

/** A text that names a folder beside a program: relative, `..` allowed, and without NUL. */
export type Beside<R extends string> = string extends R
  ? R
  : R extends '' | `/${string}` | `${string}\0${string}`
    ? never
    : R;

/** The files a run writes and the folders it links in, by their place in the folder. */
type Put = Readonly<Record<string, Uint8Array | LinkedDir<true>>>;

/** Each key that names no place inside the folder of the run makes its entry `never`. */
export type InsideKeys<P> = {
  readonly [K in keyof P]: K extends string
    ? [Inside<K>] extends [never]
      ? never
      : unknown
    : unknown;
};

export interface Program {
  /**
   * Runs the program in a fresh folder and answers the bytes of `take`. Every part is required:
   * `at` is the field of the call every refusal of the run stands at, `put` the files adx
   * writes and the folders it links in before the start, and only the variables of `env` reach
   * the program.
   */
  run<const T extends string, const P extends Put>(options: {
    at: string;
    args: readonly Arg[];
    put: P & InsideKeys<P>;
    take: T & Inside<T>;
    env: Readonly<Record<string, Arg>>;
  }): Promise<Uint8Array>;
  /** A folder beside the program, relative to the folder its file really lies in. */
  dir<const R extends string>(rel: R & Beside<R>): LinkedDir<true>;
}

class Place implements RunDir {
  declare readonly [insideRun]: true;
}

/** `undefined` is the folder itself, which only `runDir()` without an argument names. */
const places = new WeakMap<object, string | undefined>();

/** @returns the value that stands for the place; nothing is checked until the run */
export function runDirAt(rel: string | undefined): RunDir {
  const made = Object.freeze(new Place());
  places.set(made, rel);
  return made;
}

/** @returns the place a value of runDirAt stands for, or `none` for any other value */
export const runPlaceOf = (value: unknown): { rel: string | undefined } | 'none' =>
  typeof value === 'object' && value !== null && places.has(value)
    ? { rel: places.get(value) }
    : 'none';

/**
 * `readOnly`: whether the root of the folder only reads, asked at the run. `ofProgram`: a
 * folder beside a program, which a fake of that program stands for. `folder`: where the folder
 * really lies, found at the run; it throws the refusal of a folder that is not there, at the
 * field of the run where the refusal names no place of its own.
 */
export type Link = {
  readonly readOnly: () => boolean;
  readonly ofProgram: boolean;
  readonly folder: (at: string) => string;
};

class Linked<R extends boolean> implements LinkedDir<R> {
  declare readonly [linkedIn]: R;
}

const links = new WeakMap<object, Link>();

/** @returns the value that stands for the folder; nothing is looked up until the run */
export function linkedDir<R extends boolean>(link: Link): LinkedDir<R> {
  const made = Object.freeze(new Linked<R>());
  links.set(made, link);
  return made;
}

/** @returns where a folder of linkedDir lies, or undefined for any other value */
export const linkOf = (value: unknown) =>
  typeof value === 'object' && value !== null ? links.get(value) : undefined;

/** A text, or a place inside the folder of the run, relative to it; `` is the folder itself. */
export type RunPart = string | { readonly inside: string };

/**
 * A file adx writes, a folder it links in, or an empty folder it makes, at a place inside the
 * folder of the run.
 */
export type Laid =
  | { readonly rel: string; readonly bytes: Uint8Array }
  | { readonly rel: string; readonly link: string }
  | { readonly rel: string; readonly empty: true };

/**
 * The start of the program at `file`, or what a fake plays in its place: the files it leaves, the
 * exit code and text it ends with, or a run stopped after its time.
 */
export type Play =
  | { readonly file: string }
  | { readonly leaves: readonly { readonly rel: string; readonly bytes: Uint8Array }[] }
  | { readonly exit: number; readonly said: string }
  | { readonly late: true };

/**
 * `limit` is the most bytes read back of `take`, `ms` the longest the program runs, `keep` the
 * most bytes kept of each of its streams. Each argument and each value of `env` is a list of
 * parts the adapter joins.
 */
export type RunCall = {
  readonly args: readonly (readonly RunPart[])[];
  readonly put: readonly Laid[];
  readonly take: string;
  readonly limit: number;
  readonly env: Readonly<Record<string, readonly RunPart[]>>;
  readonly ms: number;
  readonly keep: number;
  readonly play: Play;
};

/**
 * `taken` is the bytes of `take`, `none` when no regular file stands there inside the folder,
 * `large` for one past the limit. `out` and `err` name each path of the folder relative to it.
 */
export type RunEnded = {
  readonly exit: number | null;
  readonly signal: string | null;
  readonly late: boolean;
  readonly ms: number;
  readonly out: string;
  readonly err: string;
  readonly taken: Uint8Array | 'none' | 'large';
};

/**
 * A run that did not come to its end. `unstarted`: the system did not start the program, with
 * the code of its error. `broken`: a step of adx the system refused, said by a place relative to
 * the folder where it has one, with the code of the error. `outside`: a place that is no place
 * inside the folder of the run. `below`: a place that lies below another place, `above`, so one
 * of the two would be a file and a folder at once. Both are of the call, or with `fake` of the
 * files a fake leaves; a file of a fake at a folder of `put` names that folder as both. `unfit`:
 * the temp folder of the system lies at a path adx does not write into an argument, since it
 * would not read the same inside a URL or an XML text. `original` is the error whole, for the
 * answer of a bug only, since it may hold the path of the folder.
 */
export type RunBroken =
  | { readonly unstarted: string; readonly original: object }
  | { readonly broken: string; readonly code: string; readonly original: object }
  | { readonly outside: string; readonly fake?: true }
  | { readonly below: string; readonly above: string; readonly fake?: true }
  | { readonly unfit: true };

export type RunResult = RunEnded | RunBroken;

export interface Programs {
  /** The first of the paths that is a regular file the system can run, links followed. */
  installed(paths: readonly string[]): string | undefined;
  /** The folder the file really lies in, every link followed. */
  folderOf(file: string): string;
  /** One run in a fresh folder, which is removed on every way out. */
  run(call: RunCall): Promise<RunResult>;
}

declare const insideRun: unique symbol;
declare const linkedIn: unique symbol;

export interface RunDir {
  readonly [insideRun]: true;
}

export type Arg = string | readonly (string | RunDir)[];

export interface LinkedDir<out ReadOnly extends boolean = boolean> {
  readonly [linkedIn]: ReadOnly;
}

type Dots = '.' | '..';

export type Inside<Relative extends string> = string extends Relative
  ? Relative
  : Relative extends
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
    : Relative;

export type Beside<Relative extends string> = string extends Relative
  ? Relative
  : Relative extends '' | `/${string}` | `${string}\0${string}`
    ? never
    : Relative;

type Inputs = Readonly<Record<string, Uint8Array | LinkedDir<true>>>;

export type InsideKeys<Entries> = {
  readonly [Key in keyof Entries]: Key extends string
    ? [Inside<Key>] extends [never]
      ? never
      : unknown
    : unknown;
};

export interface Program {
  run<const Target extends string, const Entries extends Inputs>(options: {
    at: string;
    args: readonly Arg[];
    inputs: Entries & InsideKeys<Entries>;
    target: Target & Inside<Target>;
    env: Readonly<Record<string, Arg>>;
  }): Promise<Uint8Array>;
  dir<const Relative extends string>(path: Relative & Beside<Relative>): LinkedDir<true>;
}

class Place implements RunDir {
  declare readonly [insideRun]: true;
}

const places = new WeakMap<object, string | undefined>();

export function runDirAt(path: string | undefined): RunDir {
  const made = Object.freeze(new Place());
  places.set(made, path);
  return made;
}

export const runPlaceOf = (value: unknown): { path: string | undefined } | 'none' =>
  typeof value === 'object' && value !== null && places.has(value)
    ? { path: places.get(value) }
    : 'none';

export type Link = {
  readonly readOnly: () => boolean;
  readonly ofProgram: boolean;
  readonly directory: (at: string) => string;
};

class Linked<ReadOnly extends boolean> implements LinkedDir<ReadOnly> {
  declare readonly [linkedIn]: ReadOnly;
}

const links = new WeakMap<object, Link>();

export function linkedDir<ReadOnly extends boolean>(link: Link): LinkedDir<ReadOnly> {
  const made = Object.freeze(new Linked<ReadOnly>());
  links.set(made, link);
  return made;
}

export const linkOf = (value: unknown) =>
  typeof value === 'object' && value !== null ? links.get(value) : undefined;

export type RunPart = string | { readonly inside: string };

export type Laid =
  | { readonly path: string; readonly bytes: Uint8Array }
  | { readonly path: string; readonly link: string }
  | { readonly path: string; readonly empty: true };

export type Play =
  | { readonly file: string }
  | { readonly leaves: readonly { readonly path: string; readonly bytes: Uint8Array }[] }
  | { readonly exit: number; readonly said: string }
  | { readonly late: true };

export type RunCall = {
  readonly args: readonly (readonly RunPart[])[];
  readonly inputs: readonly Laid[];
  readonly target: string;
  readonly limit: number;
  readonly env: Readonly<Record<string, readonly RunPart[]>>;
  readonly ms: number;
  readonly keep: number;
  readonly play: Play;
};

export type RunEnded = {
  readonly exit: number | null;
  readonly signal: string | null;
  readonly late: boolean;
  readonly ms: number;
  readonly out: string;
  readonly err: string;
  readonly target: Uint8Array | 'none' | 'large';
};

export type RunBroken =
  | { readonly unstarted: string; readonly original: object }
  | { readonly broken: string; readonly code: string; readonly original: object }
  | { readonly outside: string; readonly mock?: true }
  | { readonly below: string; readonly above: string; readonly mock?: true }
  | { readonly unfit: true };

export type RunResult = RunEnded | RunBroken;

export interface Programs {
  installed(paths: readonly string[]): string | undefined;
  directoryOf(file: string): string;
  run(call: RunCall): Promise<RunResult>;
}

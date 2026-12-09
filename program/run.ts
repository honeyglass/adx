/**
 * One run of a declared program: what the handler gave, checked, then the run through the port.
 *
 * ran: what `program.run` answers.
 * besideOf: where a directory beside a program lies, for `program.dir`.
 *
 * Every part of a run is required, and each is read as given: a part that is missing or has not its
 * form is a DECLARATION, a bug of the tool. A place inside the directory of the run is checked behind
 * the port, where its path is built. The program is looked for at each run, at its paths and
 * nowhere else. With a mock, adx still makes the directory, writes `inputs` and lays the files of the
 * mock in place of the start, and a directory beside the program is an empty directory, since a mock
 * stands for the whole program, which need not be installed.
 *
 * @example const pdf = await ran(soffice, { at: 'out', args, inputs, output: 'cv.pdf', env: {} });
 */
import { trySync$ } from '@honeyglass/utils/ts';
import {
  atField,
  linkOf,
  nameIssue,
  NOTHING_CHANGED,
  quoted,
  refusedWith,
  saidAnew,
  systemRefused,
  UNKNOWN_STATE,
} from '../core/index.ts';
import type { Laid, Play, Program, RunPart } from '../core/index.ts';
import type { Declared } from './declared.ts';
import { hearerOf, playOf } from './mock.ts';
import { OUTPUT_BYTES } from './limits.ts';
import { lineOf } from './line.ts';
import { failing, missing, outputOf } from './outcome.ts';
import { partsOf, shownArgs, textsOf } from './parts.ts';
import { bug, runsNow } from './runs.ts';
import type { Runs, Way } from './runs.ts';
import { servedPlay } from './served.ts';

/** What a run was given, read and checked: each argument and each value as its parts. */
type Given = {
  at: string;
  args: RunPart[][];
  env: Record<string, RunPart[]>;
  output: string;
  inputs: readonly (readonly [string, unknown])[];
};

/**
 * @param program - the program a handler runs
 * @param options - `at`, `args`, `inputs`, `output` and `env`, as the handler gave them
 * @returns the bytes of the file `output`
 * @throws the refusal of the run, as outputOf and missing say; a bug refusal, DECLARATION, for a
 * program the tool does not list, a part that is missing or wrong, or a program the test kit
 * keeps closed
 */
export async function ran(program: Program, options: unknown): Promise<Uint8Array> {
  const runs = runsNow();
  const declared = runs.listed(program);
  const given = givenOf(runs, declared.name, options);
  const play = await playFor(runs, runs.wayOf(program, declared.name), declared, given);
  if (play === 'missing') throw missing(declared, given.at);
  const mocked = 'file' in play === false;
  const result = await runs.around.programs.run({
    args: given.args,
    inputs: given.inputs.map(([path, value]) =>
      laidOf(declared.name, path, value, given.at, mocked),
    ),
    output: given.output,
    limit: declared.bytes,
    env: given.env,
    ms: declared.timeout,
    keep: OUTPUT_BYTES,
    play,
  });
  const secrets = Object.values(given.env).flatMap(textsOf);
  return outputOf(declared, { at: given.at, output: given.output, secrets }, result);
}

// The program at the first of its paths, or what its mock plays; a mock hears the run.
async function playFor(
  runs: Runs,
  way: Way,
  declared: Declared,
  given: Given,
): Promise<Play | 'missing'> {
  const { name, paths } = declared;
  if (way === 'real') {
    const file = runs.around.programs.installed(paths);
    return file === undefined ? 'missing' : { file };
  }
  const args = shownArgs(given.args);
  if (way === 'served') {
    const play = await servedPlay(runs.around, name, args);
    if (play === 'none') throw runs.closed(name);
    if (play !== 'missing' && 'unread' in play) {
      throw bug(`the mock of the program ${name} could not be read: ${play.unread}`);
    }
    return play;
  }
  const play = playOf(way.mock);
  if (play === undefined) {
    throw bug(
      `the mock of the program ${name} is neither files as bytes, an exit() of a whole number from 0 to 255, 'missing' nor 'timeout'`,
    );
  }
  hearerOf(way.mock)?.(lineOf([name, ...args]));
  return play;
}

function givenOf(runs: Runs, name: string, options: unknown): Given {
  const given = isRecord(options) ? options : {};
  const at = runs.standsAt(given.at, name);
  const { args, inputs, output, env } = given;
  if (Array.isArray(args) === false) throw bug(`a run of ${name} has no args, a list`);
  if (isRecord(inputs) === false) throw bug(`a run of ${name} has no inputs, an object`);
  if (typeof output !== 'string')
    throw bug(`a run of ${name} has no output, the file it reads back`);
  if (isRecord(env) === false) throw bug(`a run of ${name} has no env, an object`);
  const variables = Object.entries(env).map(([variable, value]) => {
    const wrong = nameIssue('variable', variable);
    if (wrong !== undefined) throw refusedWith([wrong], UNKNOWN_STATE);
    return [variable, partsIn(name, `the variable ${variable}`, value)] as const;
  });
  return {
    at,
    args: args.map((arg, index) => partsIn(name, `argument ${index + 1}`, arg)),
    env: Object.fromEntries(variables),
    output,
    inputs: Object.entries(inputs),
  };
}

function partsIn(name: string, what: string, value: unknown) {
  const parts = partsOf(value);
  if (parts === 'empty') {
    throw bug(
      `a run of ${name} names a place of an empty text in ${what}: runDir() is the directory`,
    );
  }
  if (parts !== undefined) return parts;
  throw bug(
    `a run of ${name} has ${what} that is neither a text nor a list of texts and places of runDir, or holds a NUL`,
  );
}

/**
 * An allow-list: bytes, which adx writes, or a directory `dir` made of a root that only reads or
 * of a program, which adx links in, so a run cannot change the tool's data past adx.
 */
function laidOf(name: string, path: string, value: unknown, at: string, mocked: boolean): Laid {
  if (value instanceof Uint8Array) return { path, bytes: value };
  const link = linkOf(value);
  if (link === undefined) {
    throw bug(`a run of ${name} puts at ${quoted(path)} neither bytes nor a directory of dir()`);
  }
  if (link.readOnly() === false) {
    throw bug(
      `a run of ${name} links in a directory at ${quoted(path)} of a root that takes writes`,
    );
  }
  return mocked && link.ofProgram ? { path, empty: true } : { path, link: link.directory(at) };
}

/**
 * The directory is relative to the one the program file really lies in, links followed, and may
 * lead up from it, as `../Resources/fonts` does: it is the author's fixed text, like the fixed
 * path of a root. An allow-list: a relative text that is not empty and holds no NUL.
 *
 * @param program - the program the directory lies beside
 * @param rel - the directory, relative to that of the program
 * @param at - the field of the run that links the directory in
 * @returns the real path of the directory
 * @throws `missing` for a program at none of its paths, `failed` for a directory that is not there
 * or is none, SYSTEM_REFUSED for a system error on the way, each at the field; a bug refusal,
 * DECLARATION, for a text that names no directory beside a program
 */
export function besideOf(program: Program, rel: unknown, at: string): string {
  const runs = runsNow();
  const declared = runs.listed(program);
  const { label, name, paths } = declared;
  if (typeof rel !== 'string' || rel === '' || rel.startsWith('/') || rel.includes('\0')) {
    const said = typeof rel === 'string' ? quoted(rel) : `a ${typeof rel}`;
    throw bug(`${name}.dir() names ${said}, no relative path beside the program`);
  }
  const { disk, programs } = runs.around;
  const file = programs.installed(paths);
  if (file === undefined) throw missing(declared, at);
  const found = trySync$(() => {
    const real = disk.real(disk.join(programs.directoryOf(file), rel));
    return real !== undefined && disk.entry(real) === 'directory' ? real : undefined;
  });
  if (found.error !== null) {
    const step = `looking for the directory ${quoted(rel)} beside its program`;
    const code = codeOf(found.error);
    const message = `${label}: ${step} failed with ${code}`;
    const cause = saidAnew(message, { syscall: step, code }, found.error);
    throw refusedWith([atField(systemRefused.issue(message), [at])], NOTHING_CHANGED, cause);
  }
  if (found.data !== undefined) return found.data;
  throw failing(declared, at, `${label} has no directory ${quoted(rel)} beside its program`);
}

const codeOf = (error: Error) =>
  'code' in error && typeof error.code === 'string' ? error.code : 'an error without a code';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && Array.isArray(value) === false;

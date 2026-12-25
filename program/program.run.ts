import { trySync$ } from '@honeyglass/utils/ts';
import {
  isRecord,
  linkOf,
  nameIssue,
  NOTHING_CHANGED,
  quoted,
  refusedWith,
  saidAnew,
  systemRefused,
  UNKNOWN_STATE,
} from '#core';
import type { Laid, Play, Program, RunPart } from '#core';
import type { Declared } from './declared.ts';
import { hearerOf, playOf } from './mock.ts';
import { OUTPUT_BYTES } from './limits.ts';
import { lineOf } from './line.ts';
import { failing, missing, targetOf } from './program.outcome.ts';
import { partsOf, shownArgs, textsOf } from './parts.ts';
import { bug, runsNow } from './runs.ts';
import type { Runs, Way } from './runs.ts';
import { servedPlay } from './served.ts';

type Given = {
  at: string;
  args: RunPart[][];
  env: Record<string, RunPart[]>;
  target: string;
  inputs: readonly (readonly [string, unknown])[];
};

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
    target: given.target,
    limit: declared.bytes,
    env: given.env,
    ms: declared.timeout,
    keep: OUTPUT_BYTES,
    play,
  });
  const secrets = Object.values(given.env).flatMap(textsOf);
  return targetOf(declared, { at: given.at, target: given.target, secrets }, result);
}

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
  const { args, inputs, target, env } = given;
  if (Array.isArray(args) === false) throw bug(`a run of ${name} has no args, a list`);
  if (isRecord(inputs) === false) throw bug(`a run of ${name} has no inputs, an object`);
  if (typeof target !== 'string')
    throw bug(`a run of ${name} has no target, the file it reads back`);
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
    target,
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

export function besideOf(program: Program, rel: unknown, at: string): string {
  const runs = runsNow();
  const declared = runs.listed(program);
  const { label, name, paths } = declared;
  // `..` may lead up here: the text is the author's own, like the fixed path of a root.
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
    throw refusedWith([systemRefused.issue(message).at(at)], NOTHING_CHANGED, cause);
  }
  if (found.data !== undefined) return found.data;
  throw failing(declared, at, `${label} has no directory ${quoted(rel)} beside its program`);
}

const codeOf = (error: Error) =>
  'code' in error && typeof error.code === 'string' ? error.code : 'an error without a code';

/**
 * What one call of the program gets from Node: its arguments, whether stdout is a terminal,
 * stdin, the variables, the home directory, the working directory, the disk, the store of a call,
 * the network and the programs.
 *
 * args: the arguments after the file, as Node got them.
 * around: the tokens of the arguments after the file, the terminal check that picks text or
 * JSON, the read of stdin, which only `--input -` starts, and the surroundings files read.
 *
 * @example const ran = await call(shell, around());
 */
import { homedir } from 'node:os';
import { argv, cwd, env, stdout } from 'node:process';
import type { Around } from '#core';
import { disk } from './disk.ts';
import { network } from './network.ts';
import { programs } from './run.ts';
import { scope } from './around.scope.ts';
import { stdinText } from './around.stdin.ts';
import { tokensOf } from './around.tokens.ts';

/** @returns the arguments after the file, for a program that reads them itself, as adxcheck */
export const args = () => argv.slice(2);

export function around(): Around {
  return {
    tokens: tokensOf(argv.slice(2)),
    tty: stdout.isTTY === true,
    stdin: stdinText,
    env,
    home: homedir(),
    cwd: cwd(),
    disk,
    scope,
    network,
    programs,
  };
}

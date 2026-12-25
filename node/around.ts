import { homedir } from 'node:os';
import { argv, cwd, env, stdout } from 'node:process';
import type { Around } from '#core';
import { disk } from './disk.ts';
import { network } from './network.ts';
import { programs } from './run.ts';
import { scope } from './around.scope.ts';
import { stdinText } from './around.stdin.ts';
import { tokensOf } from './around.tokens.ts';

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

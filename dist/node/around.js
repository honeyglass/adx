import { homedir } from 'node:os';
import { argv, cwd, env, stdout } from 'node:process';
import { disk } from "./disk.js";
import { network } from "./network.js";
import { programs } from "./run.js";
import { scope } from "./around.scope.js";
import { stdinText } from "./around.stdin.js";
import { tokensOf } from "./around.tokens.js";
export const args = () => argv.slice(2);
export function around() {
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

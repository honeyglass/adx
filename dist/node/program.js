import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { $try } from '@honeyglass/utils/ts';
import { fileNotFound, NOTHING_CHANGED, refusedWith } from '#core';
import { PROGRAM_MS } from "./limits.js";
import { started } from "./run.started.js";
export async function program(words, call) {
    const [first = '', ...rest] = words;
    // A word is a path only with a slash, so a file named `node` never runs in place of node.
    const file = first.includes('/') ? resolve(first) : first;
    const args = rest.map(word => (word.includes('/') && existsSync(word) ? resolve(word) : word));
    const env = { ...call.env, PATH: process.env.PATH ?? '', HOME: call.home, TMPDIR: call.tmp };
    const { data, error } = await $try(() => started(file, [...args, ...call.argv], {
        cwd: call.cwd,
        env,
        stdin: call.stdin,
        ms: PROGRAM_MS,
        keep: Infinity,
    }));
    if (error === null)
        return { exit: data.exit, out: data.out, err: data.err };
    const message = `the command line ${words.join(' ')} starts no program`;
    throw refusedWith([fileNotFound.at('command', message)], NOTHING_CHANGED, error);
}

/**
 * One whole call of a tool in the process of the test, from the arguments to the exit code.
 *
 * Samples: what only the test knows of a tool's surroundings, the type of core/, passed on.
 * RunOptions, run: what run() takes as the surroundings, and run() itself.
 *
 * run() and main() go through the same call, so the answer, the text form and the exit code are
 * the program's; only the surroundings come from the options: stdin, the variables, the mocks of
 * remotes and programs, the programs that really run, the working directory, and a fresh data directory with the seed copied in. What a handler writes with console
 * stands before the answer in stdout and stderr, as in the program.
 *
 * @example const { exitCode, stdout } = await run(hello, ['greet', '--name', 'Ada'], { tty: true });
 */
import { RefusalError } from '@honeyglass/utils/ts';
import { call, inScratch, specOf } from '#tool';
/**
 * @param tool - the value tool() returned
 * @param argv - the arguments after the program
 * @param options - the surroundings of the call
 * @returns the exit code, and what the call wrote to stdout and stderr
 * @throws a fix RefusalError for a tool that tool() did not make
 */
export async function run(tool, argv, options = {}) {
    const spec = specOf(tool);
    if (spec === undefined) {
        throw new RefusalError({
            kind: 'fix',
            step: 'run',
            reason: 'the tool was not made by tool() of this adx',
            next: 'pass the value that tool() returned',
        });
    }
    const node = await import('#node');
    const piped = options.stdin ?? null;
    const stdin = async () => (piped === null ? null : { text: piped });
    const asked = { tokens: node.tokensOf(argv), tty: options.tty ?? false, stdin };
    const { data, out, err } = await inScratch(spec, options, around => node.captured(() => call(spec, { ...around, ...asked })));
    return {
        exitCode: data.exitCode,
        stdout: `${out}${data.stdout}`,
        stderr: `${err}${data.stderr}`,
    };
}

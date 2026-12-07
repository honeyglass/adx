import type { Program } from '../core/index.ts';
/**
 * @param program - the program a handler runs
 * @param options - `at`, `args`, `inputs`, `output` and `env`, as the handler gave them
 * @returns the bytes of the file `output`
 * @throws the refusal of the run, as outputOf and missing say; a bug refusal, DECLARATION, for a
 * program the tool does not list, a part that is missing or wrong, or a program the test kit
 * keeps closed
 */
export declare function ran(program: Program, options: unknown): Promise<Uint8Array>;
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
export declare function besideOf(program: Program, rel: unknown, at: string): string;

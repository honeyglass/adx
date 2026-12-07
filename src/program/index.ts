/**
 * Programs: the programs a tool declares and runs, and their mocks in a test.
 *
 * program, runDir: a declared program, and a place inside the directory of its run.
 * Runs: the programs of one call, which the tool runs each call on.
 * declaredOf, shownOf, setupIssuesOf: what a program is, what `schema` lists of it, and what of
 * its declaration the start checks.
 * mock, standing, exit, Exit, Leaves: a mock of a program in a test, the same for the test kit,
 * and a run that ends with an exit code.
 * heard, servedBy: a mock the test kit hears in the process, and what the kit answers a tool
 * that runs as a program.
 * isProgram: whether a value is a program, so the kit tells its mock from that of a remote.
 *
 * @example const soffice = program('soffice', { label: 'LibreOffice', paths, timeout: 120_000, bytes: 20_000_000, codes: { missing, failed, timeout } });
 */
export { declaredOf, isProgram, setupIssuesOf, shownOf } from './declared.ts';
export { exit, heard, mock, standing } from './fake.ts';
export type { Exit, Leaves } from './fake.ts';
export { runDir } from './parts.ts';
export { program } from './program.ts';
export { Runs } from './runs.ts';
export { servedBy } from './served.ts';

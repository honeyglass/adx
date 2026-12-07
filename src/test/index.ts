/**
 * The entry of '@honeyglass/adx/test', the test kit.
 *
 * Checked, RunOptions, Ran, run: one whole call of a tool in the process of the test, and what
 * it left.
 * mock, reply, Reply: a mock of a remote or of a program, and an answer with a status.
 * exit, Exit: a run of a mocked program that ends with an exit code and what it wrote to stderr.
 * Samples, conformance: what only the test knows of a tool's surroundings, and the check of the
 * whole tool against the Agent DX rules adx builds in.
 *
 * @example import { conformance, run } from '@honeyglass/adx/test';
 */
export type { Ran } from '../core/index.ts';
export { exit } from '../program/index.ts';
export type { Exit } from '../program/index.ts';
export { reply } from '../remote/index.ts';
export type { Reply } from '../remote/index.ts';
export { mock } from './fake.ts';
export { conformance } from './conformance.ts';
export type { Checked, RunOptions, Samples } from './run.ts';
export { run } from './run.ts';

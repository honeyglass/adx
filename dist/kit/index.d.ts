/**
 * The entry of '@honeyglass/adx/test', the test kit.
 *
 * RunOptions, Ran, run: one whole call of a tool in the process of the test, and what
 * it left.
 * mock, reply, Reply: a mock of a remote or of a program, and a response with a status.
 * exit, Exit: a run of a mocked program that ends with an exit code and what it wrote to stderr.
 * Samples, conformance: what only the test knows of a tool's surroundings, and the check of the
 * whole tool against the Agent DX rules adx builds in.
 * adxcheck: one call of the command adxcheck, from its arguments to what it writes and its exit
 * code.
 *
 * Each function imports node/ when it runs, as tool/tool.main.ts does, so importing the kit loads
 * no module of Node.
 *
 * @example import { conformance, run } from '@honeyglass/adx/test';
 */
export type { Ran } from '#core';
export { exit } from '#program';
export type { Exit } from '#program';
export { reply } from '#remote';
export type { Reply } from '#remote';
export { mock } from './mock.ts';
export { conformance } from './conformance.ts';
export { adxcheck } from './adxcheck.ts';
export type { RunOptions, Samples } from './run.ts';
export { run } from './run.ts';

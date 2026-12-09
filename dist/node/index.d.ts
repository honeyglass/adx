/**
 * The door of '@honeyglass/adx/node', the adapter to Node: the one directory that imports node:.
 *
 * args, around, tokensOf, output, Output, catchLost: what one call of the program gets from Node,
 * its arguments as tokens by util.parseArgs, what it leaves there, and the errors no call awaited.
 * disk, network, programs: the ports through which files/, remote/ and program/ reach the system;
 * disk serves adxcheck's check of its seed too.
 * endOnSignals, nonce: what adxcheck closes on a signal, and a token no program can guess.
 * captured, TestContext: what console writes in a call of a test, and the test conformance takes.
 * scratch, seeded, snapshot, testDirectory: the test kit's scratch directories and seed, and what a
 * directory or the top of the test's working directory holds, so the kit sees what a call changed.
 * program, ProgramCall, serve: a tool run as a program by the test kit, the call it takes, and a
 * server that answers for a mock of its remote.
 * byteLength: the size of a text in bytes, as stdout carries it, for the kit's checks of an answer.
 * skillAt, placeSkill, textAt, keep, digestOf: a skill and its SKILL.md under a home, and the
 * texts and digests with which the test kit reads a skill and keeps the stored kinds' fingerprints.
 *
 * @example const node = await import('#node');
 */
export { args, around } from './around.ts';
export { captured } from './capture.ts';
export { byteLength } from './bytes.ts';
export { disk } from './disk.ts';
export { digestOf, keep, textAt } from './kept.ts';
export { endOnSignals } from './run.held.ts';
export { catchLost } from './lost.ts';
export { network } from './network.ts';
export { nonce } from './nonce.ts';
export { program } from './program.ts';
export { programs } from './run.ts';
export type { ProgramCall } from './program.ts';
export { scratch, seeded } from './scratch.ts';
export { serve } from './serve.ts';
export { placeSkill, skillAt } from './skills.ts';
export { snapshot, testDirectory } from './snapshot.ts';
export type { TestContext } from 'node:test';
export { tokensOf } from './around.tokens.ts';
export { output } from './write.ts';
export type { Output } from './write.ts';

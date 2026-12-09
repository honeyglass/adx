/**
 * The entry of '@honeyglass/adx/node', the adapter to Node: the one directory that imports node:.
 *
 * args, around, output, Output: what one call gets from Node, and what the program leaves there.
 * catchLost: the errors of the program that no call awaited.
 * disk: the file system, for adxcheck's check of its seed.
 * endOnSignals, nonce: what adxcheck closes on a signal, and a token no program can guess.
 * tokensOf: the arguments of a call as tokens, read by util.parseArgs.
 * captured: what console writes during a call in the process of a test.
 * TestContext: the test of node:test that conformance takes.
 * network: the port a remote reaches its server through.
 * scratch, seeded: the scratch directories of a call of the test kit, and its seed copied in.
 * snapshot, testDirectory: what a directory holds, and the top of the test's working directory
 * but `.git`, so the test kit sees what a call changed.
 * programs: the port a declared program is found and run through.
 * program, serve: a tool run as a program, and a server that answers for a mock of its remote.
 * byteLength: the size of a text in bytes, as stdout carries it.
 * skillAt, placeSkill: a skill by its name under a home, and a SKILL.md copied there.
 * textAt, keep, digestOf: the start of a file's text, a text written whole, and the digest of a
 * text, with which the test kit reads a skill and keeps the fingerprints of the stored kinds.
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

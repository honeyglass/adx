/**
 * Tools: tool() puts the features together into a tool, and call() runs one call of it.
 *
 * Tool, ToolSpec, tool: the tool and what tool() takes.
 * call, specOf, inScratch: one whole call, what a call reads of a tool, and the scratch directories
 * of a test, for the test kit's run().
 * seedIssues: the roots of a seed that a tool does not have, for the test kit's program.
 * textOf: the terminal form of an answer, for adxcheck.
 * SKILL_NAME: the form of a skill name, which the test kit checks before it builds a path of one.
 * ADX_CODES: every code adx raises itself, so the test kit tells a tool's own codes from them.
 *
 * @example import { call, specOf } from '#tool';
 */
export { call } from './call.ts';
export { textOf } from './text.ts';
export { SKILL_NAME } from './limits.ts';
export { ADX_CODES } from './schema.ts';
export { inScratch, seedIssues } from './scene.ts';
export type { Shell, Tool, ToolSpec } from './tool.ts';
export { specOf, tool } from './tool.ts';

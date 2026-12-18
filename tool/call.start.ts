/**
 * The start answer: the tool called alone names itself, its commands and the first steps.
 *
 * started: the answer, and its text for a person at a terminal.
 *
 * The answer holds the name, the version, what the tool does, the name of the skill or null, the
 * commands and the first steps, and no data of the tool: data comes from a command.
 * Without `start`, the first step is `schema`.
 *
 * @example if (routed.words.length === 0) return started(spec);
 */
import { commandsIn } from '#command';
import type { Answered } from '#command';
import { successAnswer } from '#core';
import type { Moved } from '#files';
import { everySchema, stepAnswer } from '#steps';
import { knows } from './schema.ts';
import { columns } from './text.ts';
import type { ResolvedSpec } from './tool.ts';

/**
 * @param spec - what the call reads of the tool
 * @param directories - each root the call moved, which the steps carry
 */
export async function started(
  spec: ResolvedSpec,
  directories: readonly Moved[],
): Promise<Answered> {
  const commands = commandsIn(spec.commands, []);
  const steps = (await spec.start?.()) ?? [everySchema];
  const next = await Promise.all(
    steps.map(step =>
      stepAnswer(step, {
        tool: spec.name,
        input: {},
        global: [],
        directories,
        knowsSchema: knows(spec),
      }),
    ),
  );
  const named = commands.map(({ command, description }) => ({
    command: `${spec.name} ${command}`,
    description,
  }));
  const result = {
    name: spec.name,
    version: spec.version,
    description: spec.description,
    skill: spec.skill ?? null,
    commands: named,
  };
  const rows = named.map(({ command, description }): [string, string] => [command, description]);
  const text = () =>
    `${spec.name} ${spec.version}: ${spec.description}\n\nCommands:\n${columns(rows)}`;
  return { answer: successAnswer(result, { next }), text };
}

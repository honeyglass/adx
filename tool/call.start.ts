import { commandsIn } from '#command';
import type { Answered } from '#command';
import { successAnswer } from '#core';
import type { Moved } from '#files';
import { everySchema, stepAnswer } from '#steps';
import { infoOf, knows } from './schema.ts';
import { columns } from './text.ts';
import type { ResolvedSpec } from './tool.ts';

export async function started(
  spec: ResolvedSpec,
  directories: readonly Moved[],
): Promise<Answered> {
  const commands = commandsIn(spec.commands, [spec.name]);
  const steps = (await spec.start?.()) ?? [everySchema];
  const next = await Promise.all(
    steps.map(step =>
      stepAnswer(step, {
        tool: spec.name,
        place: spec.name,
        input: {},
        global: [],
        directories,
        knowsSchema: knows(spec),
      }),
    ),
  );
  const result = { ...infoOf(spec), commands };
  const rows = commands.map(({ command, description }): [string, string] => [command, description]);
  const text = () =>
    `${spec.name} ${spec.version}: ${spec.description}\n\nCommands:\n${columns(rows)}`;
  return { answer: successAnswer(result, { next }), text };
}

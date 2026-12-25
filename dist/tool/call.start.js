import { commandsIn } from '#command';
import { successAnswer } from '#core';
import { everySchema, stepAnswer } from '#steps';
import { infoOf, knows } from "./schema.js";
import { columns } from "./text.js";
export async function started(spec, directories) {
    const commands = commandsIn(spec.commands, [spec.name]);
    const steps = (await spec.start?.()) ?? [everySchema];
    const next = await Promise.all(steps.map(step => stepAnswer(step, {
        tool: spec.name,
        place: spec.name,
        input: {},
        global: [],
        directories,
        knowsSchema: knows(spec),
    })));
    const result = { ...infoOf(spec), commands };
    const rows = commands.map(({ command, description }) => [command, description]);
    const text = () => `${spec.name} ${spec.version}: ${spec.description}\n\nCommands:\n${columns(rows)}`;
    return { answer: successAnswer(result, { next }), text };
}

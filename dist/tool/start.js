/**
 * The start answer: the tool called alone names itself, its commands and the first steps.
 *
 * started: the answer, and its text for a person at a terminal.
 *
 * The answer holds the name, the version, what the tool does, the name of the skill or null, the
 * commands and the first steps, and no data of the tool: data comes from a command.
 * Without `start`, the first step is `schema`.
 *
 * @example if (routed.words.length === 0) return started(shell);
 */
import { commandsIn } from "../command/index.js";
import { everySchema, stepAnswer } from "../steps/index.js";
import { knows } from "./schema.js";
import { columns } from "./text.js";
/**
 * @param shell - what the call reads of the tool
 * @param directories - each root the call moved, which the steps carry
 */
export async function started(shell, directories) {
    const commands = commandsIn(shell.commands, []);
    const steps = (await shell.start?.()) ?? [everySchema];
    const next = await Promise.all(steps.map(step => stepAnswer(step, {
        tool: shell.name,
        input: {},
        global: [],
        directories,
        knowsSchema: knows(shell),
    })));
    const result = {
        name: shell.name,
        version: shell.version,
        description: shell.description,
        skill: shell.skill ?? null,
        commands: commands.map(({ command, description }) => ({
            command: `${shell.name} ${command}`,
            description,
        })),
    };
    const rows = commands.map(({ command, description }) => [command, description]);
    const text = () => `${shell.name} ${shell.version}: ${shell.description}\n\nCommands:\n${columns(rows)}`;
    return { answer: { ok: true, result, ...(next.length > 0 ? { next } : {}) }, text };
}

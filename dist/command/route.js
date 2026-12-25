import { callStep, successAnswer } from '#core';
import { argumentsOf } from "./argv.js";
import { runnerOf } from "./command.js";
import { isTable } from "./table.js";
import { GAP } from "./limits.js";
import { optionBeforeCommand, unknownCommand, unknownOption } from "./issues.js";
export function route(root, tokens, tool, roots) {
    const before = [];
    const words = [];
    const values = rootValues(tokens, roots);
    let table = root;
    for (const [index, token] of tokens.entries()) {
        if (values.has(index))
            continue;
        if (token.kind !== 'positional') {
            const rooted = token.kind === 'option' && roots.includes(token.name);
            const value = values.has(index + 1) ? tokens[index + 1] : undefined;
            const taken = value === undefined ? [token] : [token, value];
            before.push({ token, call: [tool, ...words], rooted, taken });
            continue;
        }
        const entry = Object.hasOwn(table, token.value) ? table[token.value] : undefined;
        const runner = entry === undefined ? undefined : runnerOf(entry);
        if (runner !== undefined) {
            const rest = tokens.slice(index + 1);
            return { found: 'command', runner, rest, before: before.map(beforeCommand) };
        }
        if (entry === undefined || isTable(entry) === false) {
            const read = rootDirectories(tokens, roots, tool);
            const own = words.length === 0 ? read.issues : [];
            const issues = [...before.map(beforeCommand), unknownWord(tool, words, token.value), ...own];
            return { found: 'nothing', issues, directories: directoriesOf(read) };
        }
        words.push(token.value);
        table = entry;
    }
    const read = rootDirectories(tokens, roots, tool);
    if (words.length === 0)
        return alone(table, before, read);
    const call = [tool, ...words];
    const issues = before.map(one => (one.rooted ? unchanged(one, call) : withoutCommand(one)));
    if (issues.length > 0)
        return { found: 'nothing', issues, directories: directoriesOf(read) };
    return { found: 'group', words, table, directories: {} };
}
export function rootValues(tokens, roots) {
    return new Set(tokens.flatMap((token, index) => token.kind === 'option' &&
        roots.includes(token.name) &&
        token.inlineValue !== true &&
        tokens[index + 1]?.kind === 'positional'
        ? [index + 1]
        : []));
}
export const commandWords = (tokens, roots) => {
    const values = rootValues(tokens, roots);
    return tokens.flatMap((token, index) => token.kind === 'positional' && values.has(index) === false ? [token.value] : []);
};
function alone(table, before, read) {
    const others = before.filter(one => one.rooted === false).map(withoutCommand);
    const issues = [...read.issues, ...others];
    if (issues.length > 0)
        return { found: 'nothing', issues, directories: directoriesOf(read) };
    return { found: 'group', words: [], table, directories: directoriesOf(read) ?? {} };
}
function rootDirectories(tokens, roots, tool) {
    const values = rootValues(tokens, roots);
    const taken = tokens.filter((token, index) => values.has(index) || (token.kind === 'option' && roots.includes(token.name)));
    const options = new Map(roots.map(name => [name, { name, type: 'string', repeats: false }]));
    return argumentsOf(taken, options, { command: tool, listable: new Set() });
}
const directoriesOf = (read) => read.issues.length > 0
    ? undefined
    : Object.fromEntries(Object.entries(read.adx).map(([name, directory]) => [name, `${directory}`]));
const rawOf = (token) => (token.kind === 'option' ? token.rawName : '--');
const pathOf = (token) => (token.kind === 'option' ? token.name : '--');
const beforeCommand = ({ token }) => optionBeforeCommand.at(pathOf(token), `${rawOf(token)} stands before the command`);
const withoutCommand = ({ token, call }) => optionBeforeCommand
    .at(pathOf(token), `${rawOf(token)} needs a command, and ${call.join(' ')} names none`)
    .next(callStep('lists the commands', call));
const unchanged = ({ token, taken }, call) => unchangedBy(token, taken[1], call.join(' ')).next(callStep('lists the commands', call));
export function unchangedBy(token, after, place) {
    const value = after?.kind === 'positional'
        ? after.value
        : token.kind === 'option' && token.inlineValue === true
            ? token.value
            : undefined;
    const was = value === undefined ? '' : ` (its value was ${value})`;
    return unknownOption.at(pathOf(token), `${rawOf(token)} changes nothing here: ${place} answers the same in every directory, so leave it out${was}`);
}
function unknownWord(tool, words, word) {
    const call = [tool, ...words];
    const place = call.join(' ');
    return unknownCommand
        .issue(`${place} has no command ${word}`)
        .next(callStep('lists the commands', call));
}
export function listed(table, call) {
    const commands = commandsIn(table, call);
    const width = Math.max(0, ...commands.map(({ command }) => command.length)) + GAP;
    const text = () => commands.map(({ command, description }) => `${command.padEnd(width)}${description}\n`).join('');
    return { answer: successAnswer({ commands }), text };
}
export function commandsIn(table, call) {
    return Object.entries(table).flatMap(([word, entry]) => {
        const runner = runnerOf(entry);
        if (runner !== undefined)
            return [{ command: [...call, word].join(' '), description: runner.spec.description }];
        return isTable(entry) ? commandsIn(entry, [...call, word]) : [];
    });
}

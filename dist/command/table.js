import { declaration } from '#core';
import { runnerOf } from "./command.js";
import { ONE_WORD } from "./limits.js";
export const isWord = (key) => ONE_WORD.test(key);
export const isTable = (value) => Object.values(value).every(entry => typeof entry === 'object' && entry !== null);
export function placeAll(table, tool, words = []) {
    for (const [word, entry] of Object.entries(table)) {
        const runner = runnerOf(entry);
        const { through, sources, roots, act } = tool;
        const called = [...words, word].join(' ');
        const place = { tool: tool.name, words: called, through, sources, roots, act };
        if (runner !== undefined)
            runner.places.push(place);
        else if (isTable(entry))
            placeAll(entry, tool, [...words, word]);
    }
}
export function declarationIssues(table) {
    return [...keyIssues(table, []), ...[...runnersIn(table)].flatMap(runnerIssues)];
}
export function runnersIn(table) {
    const runners = Object.values(table).flatMap(entry => {
        const runner = runnerOf(entry);
        if (runner !== undefined)
            return [runner];
        return isTable(entry) ? [...runnersIn(entry)] : [];
    });
    return new Set(runners);
}
function keyIssues(table, words) {
    return Object.entries(table).flatMap(([word, entry]) => {
        const issues = isWord(word) ? [] : [badKey(word, words)];
        if (runnerOf(entry) === undefined && isTable(entry))
            issues.push(...keyIssues(entry, [...words, word]));
        return issues;
    });
}
function badKey(word, words) {
    const where = words.length === 0 ? 'the table' : `the group ${words.join(' ')}`;
    const message = `the key ${JSON.stringify(word)} of ${where} is no word of letters, digits and -`;
    return declaration.issue(message);
}
function runnerIssues(runner) {
    const places = runner.places.map(({ tool, words }) => `${tool} ${words}`);
    const own = [...runner.clashes(), ...runner.exampleIssues()];
    if (places.length < 2)
        return own;
    const twice = declaration.issue(`one command stands at ${places.join(' and at ')}`);
    return [twice, ...own];
}

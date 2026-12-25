import { trySync$ } from '@honeyglass/utils/ts';
import { codePointsIn, inputTooLarge, invalidInput, isRecord, STDIN_LIMIT } from '#core';
import { FROM_STDIN, PROTO } from "./limits.js";
import { invalidJson, missingInput, repeatedOption } from "./issues.js";
export async function jsonInput(given, value, stdin) {
    if (value !== FROM_STDIN)
        return withJson(given, value, '--input');
    if (stdin === undefined)
        return { input: given, issues: [] };
    const piped = await stdin();
    if (piped === null || ('text' in piped && piped.text.trim() === '')) {
        return refused(missingInput.at('input', '--input - reads stdin, and nothing is piped in'));
    }
    if ('utf8' in piped)
        return refused(invalidJson.at('input', 'stdin holds bytes that are no UTF-8'));
    if (codePointsIn(piped.text) > STDIN_LIMIT) {
        const message = `stdin holds more than ${STDIN_LIMIT} characters`;
        return refused(inputTooLarge.at('input', message));
    }
    return withJson(given, piped.text, 'stdin');
}
function withJson(given, text, source) {
    const parsed = trySync$(() => JSON.parse(text));
    if (parsed.error !== null) {
        return refused(invalidJson.at('input', `${source} holds no JSON: ${parsed.error.message}`));
    }
    const json = parsed.data;
    if (isRecord(json) === false)
        return refused(invalidJson.at('input', `${source} holds no JSON object`));
    const protos = protoPaths(json, []).map(([field, ...below]) => invalidInput.at([field, ...below], `the input has no field ${PROTO}`));
    const twice = Object.keys(json).filter(key => Object.hasOwn(given, key));
    const issues = twice.map(key => repeatedOption.at(key, `${key} came as an option and in --input`));
    return { input: { ...given, ...json }, issues: [...protos, ...issues] };
}
function protoPaths(value, path) {
    const entries = Array.isArray(value)
        ? value.map((item, index) => [index, item])
        : isRecord(value)
            ? Object.entries(value)
            : [];
    return entries.flatMap(([key, item]) => {
        const at = [...path, key];
        const [field, ...below] = at;
        const own = key === PROTO && typeof field === 'string' ? [[field, ...below]] : [];
        return [...own, ...protoPaths(item, at)];
    });
}
const refused = (issue) => ({ input: {}, issues: [issue] });

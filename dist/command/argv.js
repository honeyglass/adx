import { isArray, isDecimal, missingValue, withValues } from '#core';
import { repeatedOption, unexpectedArgument, unexpectedValue, unknownOption } from "./issues.js";
export function argumentsOf(tokens, options, call) {
    const read = { given: {}, adx: {}, listed: undefined, seen: new Set(), issues: [] };
    let waiting;
    for (const token of tokens) {
        if (token.kind === 'positional' && waiting !== undefined) {
            valued(read, waiting, token.value, call);
            waiting = undefined;
            continue;
        }
        if (waiting !== undefined)
            alone(read, waiting, call);
        waiting =
            token.kind === 'option' ? opened(read, token, options.get(token.name), call) : undefined;
        if (token.kind === 'positional')
            read.issues.push(strayArgument(token.value, call));
        if (token.kind === 'option-terminator')
            read.issues.push(strayArgument('--', call));
    }
    if (waiting !== undefined)
        alone(read, waiting, call);
    return read;
}
function opened(read, token, option, call) {
    const waiting = { option, token };
    if (option?.type === 'boolean') {
        if (token.inlineValue === true) {
            const message = `${token.rawName} is a boolean option and takes no value`;
            read.issues.push(unexpectedValue.at(pathOf(waiting), message));
            return undefined;
        }
        set(read, option, true, token);
        return undefined;
    }
    if (token.inlineValue !== true)
        return waiting;
    valued(read, waiting, token.value ?? '', call);
    return undefined;
}
function valued(read, waiting, value, call) {
    const { option, token } = waiting;
    if (option === undefined) {
        const message = `${call.command} has no option ${token.rawName} (its value was ${value})`;
        read.issues.push(unknownOption.at(pathOf(waiting), message));
        return;
    }
    set(read, option, option.type === 'number' ? numberOf(value) : value, token);
}
function alone(read, waiting, call) {
    const { option, token } = waiting;
    if (option === undefined) {
        const message = `${call.command} has no option ${token.rawName}`;
        read.issues.push(unknownOption.at(pathOf(waiting), message));
        return;
    }
    if (call.listable.has(option.name)) {
        if (once(read, option, token) === false)
            return;
        if (read.listed === undefined || read.listed === option.name) {
            read.listed = option.name;
            return;
        }
        const message = `${token.rawName} came without a value, and --${read.listed} lists its values`;
        const issue = missingValue.at(pathOf(waiting), message);
        read.issues.push(option.values === undefined ? issue : withValues(issue, option.values));
        return;
    }
    const message = `${token.rawName} came without a value`;
    read.issues.push(missingValue.at(pathOf(waiting), message));
}
function set(read, option, value, token) {
    if (once(read, option, token) === false)
        return;
    const into = option.field === undefined ? read.adx : read.given;
    const key = option.field ?? option.name;
    const before = Object.hasOwn(into, key) ? into[key] : undefined;
    into[key] = option.repeats ? [...(isArray(before) ? before : []), value] : value;
}
function once(read, option, token) {
    if (option.repeats)
        return true;
    if (read.seen.has(option.name) === false) {
        read.seen.add(option.name);
        return true;
    }
    const path = option.field ?? option.name;
    read.issues.push(repeatedOption.at(path, `${token.rawName} came twice`));
    return false;
}
const strayArgument = (argument, call) => unexpectedArgument.at(argument, `${call.command} takes no argument after its options`);
const pathOf = ({ option, token }) => option?.field ?? token.name;
const numberOf = (text) => (isDecimal(text) ? Number(text) : text);
export const optionName = (field) => field
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();

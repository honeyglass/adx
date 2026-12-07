/**
 * adx's own command `schema`: what every command takes, the schemas, actions, codes and limits.
 *
 * namesSchema, schemaAnswer: whether a call names `schema`, and its answer.
 * schemaTargetOf, knows: the schema or the command a name after `schema` shows, and whether
 * `schema` knows a name.
 *
 * `schema` alone names every command with its input, the schemas, the options adx gives each kind
 * of command, the roots with what each holds, its default location, its variable and option, the remotes by name and their variables,
 * never their values, the programs with the words, the paths and the limits of each, the stored kinds with the version each is written in, what each action
 * asks the caller, adx's own codes followed by every other code made in the process, and the
 * limits a call meets. `schema <command>` shows the input as JSON Schema with what --help shows,
 * and of a list its item and its listing: its key, the fields of its outline and its page size;
 * `schema <name>` shows the schema of that name. Each prints the JSON Schema of the same Zod
 * schema adx checks with, so the two never differ. `schema` comes before the command table, and
 * takes no option: it answers the same in every directory, so the option of a root changes nothing
 * here and is refused as such.
 *
 * @example if (namesSchema(shell, tokens)) return schemaAnswer(shell, tokens);
 */
import { commandWords, PAGE_SIZE, refused, rootValues, runnersIn, SHARED_OPTIONS, unchangedBy, } from "../command/index.js";
import { ADX_CODES, codesMade, exitCodeOf, factsOf, LARGE_OUTPUT, LONG_LIST, movable, STDIN_LIMIT, unknownCommand, unknownOption, } from "../core/index.js";
import { CHANGES_BYTES, CHANGES_LIMIT, descriptionOf, NAME_BYTES, rootOptions, shownLocation, } from "../files/index.js";
import { nameOf, PAUSE_MS, REDIRECTS, RESPONSE_BYTES, RETRIES, TIMEOUT_MS, variablesOf, } from "../remote/index.js";
import { declaredOf, shownOf } from "../program/index.js";
import { jsonSchemaOf } from "../schemas/index.js";
/** The word of adx's own command. */
export const SCHEMA = 'schema';
/** What each action asks the caller to do, in the order of the guide's table of actions. */
const ACTIONS = [
    ['fix', 'the caller fixes the input: change the call and run it again'],
    ['ask', 'only the person can solve it: stop and ask'],
    ['retry', 'a later call may succeed: call again later'],
    ['bug', 'the tool broke: stop and tell the person'],
];
/** Each limit a call meets, from the one constant that sets it. */
const LIMITS = [
    {
        limit: 'stdin',
        most: STDIN_LIMIT,
        unit: 'characters',
        description: 'the input --input - reads from stdin; more is INPUT_TOO_LARGE',
    },
    {
        limit: 'page',
        most: PAGE_SIZE,
        unit: 'items',
        description: 'one page of a list that names no page size of its own',
    },
    {
        limit: 'array',
        most: LONG_LIST,
        unit: 'entries',
        description: 'one array in the answer of a read without an output schema; more is a DECLARATION bug',
    },
    {
        limit: 'output',
        most: LARGE_OUTPUT,
        unit: 'bytes',
        description: 'the output of a read without an output schema; more is a DECLARATION bug',
    },
    {
        limit: 'changes',
        most: CHANGES_LIMIT,
        unit: 'entries',
        description: 'each list of changes a replace answers; more counts the rest',
    },
    {
        limit: 'changes file',
        most: CHANGES_BYTES,
        unit: 'bytes',
        description: 'the old file a replace reads for its changes; a larger one changes as a whole',
    },
    {
        limit: 'name',
        most: NAME_BYTES,
        unit: 'bytes',
        description: 'one name of a file or directory in a path',
    },
    {
        limit: 'server response',
        most: RESPONSE_BYTES,
        unit: 'bytes',
        description: 'the response adx reads from a server',
    },
    {
        limit: 'server timeout',
        most: TIMEOUT_MS,
        unit: 'milliseconds',
        description: 'one try of a request to a server and its response',
    },
    {
        limit: 'server redirects',
        most: REDIRECTS,
        unit: 'redirects',
        description: 'the redirects a public remote follows in one try',
    },
    {
        limit: 'server retries',
        most: RETRIES,
        unit: 'tries',
        description: 'the tries of a read again, after a network error, a 429 or a 503',
    },
    {
        limit: 'server pause',
        most: PAUSE_MS,
        unit: 'milliseconds',
        description: 'the pause before the first try again; each further pause is twice the one before',
    },
];
/**
 * The words are read as `route` reads them, so the value of a root option is no word.
 *
 * @returns whether the first word of the call is `schema`
 */
export const namesSchema = (shell, tokens) => commandWords(tokens, movable(rootOptions(shell.roots)).map(({ name }) => name))[0] === SCHEMA;
/**
 * @param shell - what the call reads of the tool
 * @param tokens - every token of the call
 * @returns the answer of `schema`, or the refusal of an option or of a name it does not know
 */
export function schemaAnswer(shell, tokens) {
    const every = {
        description: 'shows every command and its input',
        command: `${shell.name} schema`,
    };
    const roots = movable(rootOptions(shell.roots)).map(({ name }) => name);
    const [option, ...more] = optionIssues(tokens, every, roots);
    if (option !== undefined)
        return refused([option, ...more]);
    const name = commandWords(tokens, roots).slice(1).join(' ');
    if (name === '')
        return answer(overviewOf(shell));
    const target = schemaTargetOf(shell, name);
    if (target === undefined)
        return refused([unknownName(name, every)]);
    if (target.schema !== undefined)
        return answer({ schema: jsonSchemaOf(target.schema, 'input') });
    return answer(commandSchemaOf(target.runner));
}
/**
 * Where a schema and a group share a word, the word names the schema, since a group has no schema
 * of its own and each of its commands has more words.
 *
 * @param shell - what the call reads of the tool
 * @param name - a schema, or a command by its words, such as `profile set`
 * @returns the schema or the command, or undefined for a name `schema` does not know
 */
export function schemaTargetOf(shell, name) {
    const schema = Object.hasOwn(shell.schemas, name) ? shell.schemas[name] : undefined;
    if (schema !== undefined)
        return { schema };
    const runner = [...runnersIn(shell.commands)].find(listed => listed.name === name);
    return runner === undefined ? undefined : { runner };
}
/** @returns whether `schema` of the tool shows the name, for a step to it */
export const knows = (shell) => (name) => schemaTargetOf(shell, name) !== undefined;
function overviewOf(shell) {
    const commands = [...runnersIn(shell.commands)].map(runner => ({
        command: `${shell.name} ${runner.name}`,
        description: runner.description,
        input: jsonSchemaOf(runner.input, 'input'),
    }));
    const actions = Object.fromEntries(ACTIONS.map(([action, description]) => [
        action,
        { exitCode: exitCodeOf({ ok: false, action }), description },
    ]));
    const roots = shell.roots.map(root => {
        const [{ variable } = {}] = rootOptions([root]);
        return {
            root: root.name,
            description: descriptionOf(root),
            location: shownLocation(root, shell.name),
            ...(variable === undefined ? {} : { variable, option: `--${root.name}` }),
        };
    });
    const remotes = shell.remotes.flatMap(remote => nameOf(remote) ?? []);
    const variables = shell.remotes.flatMap(variablesOf);
    const programs = shell.programs.flatMap(program => {
        const declared = declaredOf(program);
        return declared === undefined ? [] : [shownOf(declared)];
    });
    const stored = shell.stored.map(({ name, version }) => ({ name, version }));
    const codes = codesOf();
    const schemas = Object.keys(shell.schemas);
    return {
        commands,
        schemas,
        options: SHARED_OPTIONS,
        roots,
        remotes,
        variables,
        programs,
        stored,
        actions,
        codes,
        limits: LIMITS,
    };
}
// adx's own codes first, then each other name code() made in the process, as its first code()
// made it.
function codesOf() {
    const codes = [...ADX_CODES, ...codesMade()].map(factsOf);
    return codes.filter((facts, i) => codes.findIndex(other => other.code === facts.code) === i);
}
function commandSchemaOf(runner) {
    const { command, description, ...facts } = runner.schemaFacts();
    const output = runner.output();
    const item = runner.item();
    return {
        command,
        description,
        input: jsonSchemaOf(runner.input, 'input'),
        ...facts,
        ...(item === undefined ? {} : { item: jsonSchemaOf(item, 'output') }),
        ...(output === undefined ? {} : { output: jsonSchemaOf(output, 'output') }),
    };
}
const answer = (result) => ({ answer: { ok: true, result } });
// `schema` answers the same in every directory, so the option of a root changes nothing here.
function optionIssues(tokens, every, roots) {
    const values = rootValues(tokens, roots);
    return tokens.flatMap((token, index) => {
        if (token.kind === 'positional')
            return [];
        const value = values.has(index + 1) ? tokens[index + 1] : undefined;
        const issue = roots.includes(pathOf(token))
            ? unchangedBy(token, value, `${every.command}`)
            : unknownOption.at(pathOf(token), `schema takes no option ${rawOf(token)}`);
        return [issue.command(every)];
    });
}
const unknownName = (name, every) => unknownCommand
    .issue(`${every.command} knows no ${name}: it shows a command or a schema`)
    .command(every);
const rawOf = (token) => (token.kind === 'option' ? token.rawName : '--');
const pathOf = (token) => (token.kind === 'option' ? token.name : '--');

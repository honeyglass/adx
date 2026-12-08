/**
 * The setup of a tool that the compiler cannot see, checked at the start of every call.
 *
 * setupIssues: one DECLARATION issue per mistake: in the command table, per command an `after`,
 * a keyOf or a detailOf names that the tool does not list, per code that has a second hint, per
 * hint whose step names a command the tool does not list or a name `schema` does not know, for
 * a command or a group named `schema`, per name of `schemas` that is no word or has the word of a
 * command, per list whose pages or detail command do not fit, per effect with `apply` and no
 * `verify`, per id() field without a source, per place where an example fails the input of its
 * command, per remote whose own URL or token cannot work, per program whose declaration lacks a
 * part or has one without its form, per stored kind whose versions do not run from the newest
 * down or whose format has a field `version`, for a skill whose name has not the form of one, per
 * code made in two ways, under a name of adx or without the form of a code, and per name of the
 * tool, a root, a stored kind or a variable without its form, or a root named like an option of
 * adx, per root without a `description`, per place of an input or of `schemas` whose kind of schema
 * the walks for unknown keys and line breaks cannot look into, per path field of an input without
 * its `label`, and per root whose `readOnly` is no boolean and per file to write into a root
 * that only reads, and per file field whose remote the tool does not list or is not public.
 *
 * The function of a hint gets nothing, so its step is checked here, before any call. Every other
 * step is made in a function that a call runs, such as `next`, so the answer checks it when it
 * writes the step out.
 *
 * A remote the tool does not list shows only at its first request: a remote is a value of the
 * author's files, and nothing tells which of them a command reads before it runs. The remote of
 * an inFile is the exception: the field names it.
 *
 * @example const [wrong, ...more] = setupIssues(shell, around.network);
 */
import { ADX_OPTIONS, declarationIssues, followsOf, isWord, runnerOf, runnersIn, } from "../command/index.js";
import { ADX_CODES, codesMade, declaration, factsOf, isId, nameIssue, partsOfStep, schemasIn, unknownKindsIn, } from "../core/index.js";
import { descriptionOf, fixedIssue, isReadOnly, isUnnamed, locationIssue, markerIssue, readOnlyIssue, remoteOf, rootOptions, rootsOf, writtenRoot, } from "../files/index.js";
import { setupIssuesOf as programIssuesOf } from "../program/index.js";
import { nameOf, serverOf, setupIssuesOf, variablesOf } from "../remote/index.js";
import { codeOf, schemaNameOf, stepOfHint } from "../steps/index.js";
import { kindIssues } from "../stored/index.js";
import { refOf } from "../values/index.js";
import { detailsOf } from "./detail.js";
import { SKILL_NAME } from "./limits.js";
import { knows, SCHEMA } from "./schema.js";
import { VERSION } from "./version.js";
/**
 * @param shell - what the call reads of the tool
 * @param network - the parser of the call, which reads each URL as its requests would
 */
export function setupIssues(shell, network) {
    return [
        ...declarationIssues(shell.commands),
        ...afterIssues(shell),
        ...refIssues(shell),
        ...hintIssues(shell),
        ...shell.hints.flatMap(made => hintStepIssues(shell, made)),
        ...schemaIssues(shell),
        ...schemaNameIssues(shell),
        ...listIssues(shell),
        ...verifyIssues(shell),
        ...idIssues(shell),
        ...shell.remotes.flatMap(remote => setupIssuesOf(remote, network)),
        ...shell.programs.flatMap(programIssuesOf),
        ...shell.stored.flatMap(kindIssues),
        ...skillIssues(shell),
        ...codeIssues(),
        ...nameIssues(shell),
        ...schemaKindIssues(shell),
        ...unnamedPathIssues(shell),
        ...readOnlyIssues(shell),
        ...unlistedRootIssues(shell),
        ...remoteFieldIssues(shell),
    ];
}
// An allow-list: an inFile that takes an address reads it only through a public remote of the
// tool. A server remote passed where the types do not look, such as from an untyped tool, has a
// get of a path, never of a URL.
function remoteFieldIssues(shell) {
    return [...runnersIn(shell.commands)].flatMap(runner => schemasIn(runner.input).flatMap(({ schema, below }) => {
        const remote = remoteOf(schema);
        if (remote === undefined)
            return [];
        const field = `${shell.name} ${runner.name} has a file field at ${below.join('.') || 'its top'} that reads the remote ${nameOf(remote) ?? 'that no remote() made'}`;
        return [
            ...(shell.remotes.includes(remote)
                ? []
                : [`${field}, which is not in the remotes of ${shell.name}`]),
            ...(serverOf(remote)?.public === true ? [] : [`${field}, which is not public`]),
        ].map(message => declaration.issue(message));
    }));
}
// An allow-list: a field of several roots takes only roots of the tool. The path lies in one of
// them, so each must have a directory; one root of a field is refused where it is used.
function unlistedRootIssues(shell) {
    return [...runnersIn(shell.commands)].flatMap(runner => schemasIn(runner.input).flatMap(({ schema, below }) => {
        const roots = rootsOf(schema);
        if (roots.length < 2)
            return [];
        const at = below.join('.') || 'its top';
        return roots
            .filter(root => shell.roots.includes(root) === false)
            .map(root => declaration.issue(`${shell.name} ${runner.name} has a path field at ${at} in the root ${root.name}, which is not in the roots of ${shell.name}`));
    }));
}
// A root that only reads takes no write, so a field that names a file to write there could
// never pass; the plan refuses such a write too, for a file the handler names.
function readOnlyIssues(shell) {
    const fields = [...runnersIn(shell.commands)].flatMap(runner => schemasIn(runner.input).flatMap(({ schema, below }) => {
        const root = writtenRoot(schema);
        if (root === undefined || isReadOnly(root) === false)
            return [];
        const at = below.join('.') || 'its top';
        return [
            declaration.issue(`${shell.name} ${runner.name} has a file to write at ${at} in the root ${root.name}, which only reads`),
        ];
    }));
    const roots = shell.roots.flatMap(root => [
        readOnlyIssue(root),
        fixedIssue(root),
        markerIssue(root),
        locationIssue(root),
    ]);
    return [...roots.filter(issue => issue !== undefined), ...fields];
}
// adx names a file by its label in every issue of it, so a path field must have one.
function unnamedPathIssues(shell) {
    return [...runnersIn(shell.commands)].flatMap(runner => schemasIn(runner.input)
        .filter(({ schema }) => isUnnamed(schema))
        .map(({ below }) => declaration.issue(`${shell.name} ${runner.name} has a path field at ${below.join('.') || 'its top'} without label`)));
}
// The input of each command and each schema is walked for unknown keys and line breaks, so a kind
// the walk cannot look into is refused here, before any value reaches it.
function schemaKindIssues(shell) {
    const schemas = [
        ...[...runnersIn(shell.commands)].map(runner => ({
            about: `${shell.name} ${runner.name}`,
            schema: runner.input,
        })),
        ...Object.entries(shell.schemas).map(([name, schema]) => ({
            about: `the schema ${name}`,
            schema,
        })),
    ];
    return schemas.flatMap(({ about, schema }) => unknownKindsIn(schema).map(({ below, kind }) => declaration.issue(`${about} takes a ${kind} at ${below.join('.') || 'its top'}, which adx cannot check for unknown keys and line breaks`)));
}
/** The options a root option would hide: those adx gives a command, and the tool's own. */
const TAKEN = new Set([...ADX_OPTIONS, VERSION]);
// The names end up in paths, command lines and answers, so each keeps to its form.
function nameIssues(shell) {
    const variables = [
        ...rootOptions(shell.roots).flatMap(({ variable }) => variable ?? []),
        ...shell.remotes.flatMap(remote => variablesOf(remote).map(({ variable }) => variable)),
    ];
    const taken = shell.roots
        .filter(root => TAKEN.has(root.name))
        .map(root => declaration.issue(`the root ${root.name} has the name of an option of adx`));
    // `schema` says what each root holds, as it says what each command does.
    const unsaid = shell.roots
        .filter(root => descriptionOf(root) === undefined)
        .map(root => declaration.issue(`the root ${root.name} has no description`));
    return [
        nameIssue('tool', shell.name),
        nameIssue('version', shell.version),
        ...shell.roots.map(root => nameIssue('root', root.name)),
        ...shell.stored.map(kind => nameIssue('kind', kind.name)),
        ...variables.map(variable => nameIssue('variable', variable)),
        ...taken,
        ...unsaid,
    ].filter(issue => issue !== undefined);
}
// `schema` lists each code once by its name, so a name must say one action and one hint, and not
// hide one of adx's. Every code of the process counts: it is one registry.
function codeIssues() {
    const adx = new Set(ADX_CODES.map(made => factsOf(made).code));
    const own = codesMade()
        .filter(made => ADX_CODES.includes(made) === false)
        .map(factsOf);
    const names = [...new Set(own.map(({ code }) => code))];
    return names.flatMap(name => {
        const unnamed = nameIssue('code', name);
        if (unnamed !== undefined)
            return [unnamed];
        if (adx.has(name)) {
            return [
                declaration.issue(`the tool makes the code ${name}, which is one of adx's own: rename it`),
            ];
        }
        const ways = new Set(own.filter(({ code }) => code === name).map(({ action, hint }) => `${action}: ${hint}`));
        if (ways.size < 2)
            return [];
        return [
            declaration.issue(`the code ${name} is made in ${ways.size} ways (${[...ways].join(' | ')}): make it once`),
        ];
    });
}
// The test kit finds the skill by its name under ~/.claude/skills/, so the name is part of a path.
function skillIssues({ skill }) {
    if (skill === undefined || SKILL_NAME.test(skill))
        return [];
    const message = `the skill ${JSON.stringify(skill)} is no name of lowercase letters, digits and -, of at most 64 characters`;
    return [declaration.issue(message)];
}
// An id names something that exists, so its option lists the values it takes (rule 13).
function idIssues(shell) {
    return [...runnersIn(shell.commands)].flatMap(runner => runner
        .fields()
        .filter(({ field }) => isId(runner.input.shape[field]) && runner.sourceOf(field) === undefined)
        .map(({ field }) => declaration.issue(`${shell.name} ${runner.name} has the id field ${field}, and no source in values lists its values`)));
}
// A step from step(), or of any other value, names no command, and the issues of the code
// need one.
function hintStepIssues(shell, made) {
    const step = stepOfHint(made);
    if (step === undefined)
        return [];
    const about = `the hint for ${codeOf(made)}`;
    const target = partsOfStep(step)?.target;
    const name = schemaNameOf(step);
    if (target !== undefined) {
        const listed = [...runnersIn(shell.commands)].some(runner => runner === target);
        if (listed)
            return [];
        const message = `${about} names the command that ${target.description}, and ${shell.name} does not list it`;
        return [declaration.issue(message)];
    }
    if (name === undefined)
        return [declaration.issue(`${about} names no command`)];
    if (name === '' || knows(shell)(name))
        return [];
    return [
        declaration.issue(`${about} names ${shell.name} schema ${name}, and schema knows no ${name}`),
    ];
}
// After a failed send only the verify can show what the call left.
function verifyIssues(shell) {
    return [...runnersIn(shell.commands)]
        .filter(runner => runner.spec.apply !== undefined && runner.spec.verify === undefined)
        .map(runner => declaration.issue(`${shell.name} ${runner.name} has apply and no verify, the call that shows what it left`));
}
// A page of no whole number of items never ends. An outline that hides a field needs the one
// command that shows an item in full, and two such commands leave the step after a page to the
// order of the table.
function listIssues(shell) {
    const lists = [...runnersIn(shell.commands)].filter(runner => runner.kind === 'list');
    return lists.flatMap(list => {
        const name = `${shell.name} ${list.name}`;
        const size = list.pageSize();
        const sized = Number.isSafeInteger(size) && size > 0;
        const details = detailsOf(shell, list).map(({ target }) => `${shell.name} ${target.name}`);
        const hidden = list.hidden().join(', ');
        return [
            ...(sized ? [] : [`${name} has the page size ${size}, and a page holds 1 item or more`]),
            ...(details.length > 1 ? [`${details.join(' and ')} each show one item of ${name}`] : []),
            ...(details.length === 0 && hidden !== ''
                ? [`${name} hides ${hidden} in its outline, and no detailOf of it names a command`]
                : []),
        ].map(message => declaration.issue(message));
    });
}
// adx's own schema takes the first word of a call, so a command or a group of that word never runs.
function schemaIssues(shell) {
    if (Object.hasOwn(shell.commands, SCHEMA) === false)
        return [];
    const message = `${shell.name} lists a command or a group ${SCHEMA}, and adx's own ${shell.name} ${SCHEMA} hides it: rename it`;
    return [declaration.issue(message)];
}
// `schema <word>` names a schema or a command; a group may share its word, and the schema wins.
function schemaNameIssues(shell) {
    return Object.keys(shell.schemas).flatMap(name => {
        if (isWord(name) === false) {
            const message = `the schema ${JSON.stringify(name)} is no word of letters, digits and -`;
            return [declaration.issue(message)];
        }
        const entry = Object.hasOwn(shell.commands, name) ? shell.commands[name] : undefined;
        if (entry === undefined || runnerOf(entry) === undefined)
            return [];
        return [
            declaration.issue(`the schema ${name} has the word of the command ${shell.name} ${name}`),
        ];
    });
}
// Two hints for one code would leave the command of its issues to their order.
function hintIssues(shell) {
    const codes = shell.hints.map(codeOf);
    return codes
        .filter((code, i) => codes.indexOf(code) < i)
        .map(code => declaration.issue(`${shell.name} has a second hint for the code ${code}`));
}
// A key of a list no tool lists names no call that lists the keys.
function refIssues(shell) {
    const listed = runnersIn(shell.commands);
    return [...listed].flatMap(runner => runner.fields().flatMap(({ field }) => {
        const source = runner.sourceOf(field);
        const ref = source === undefined ? undefined : refOf(source);
        if (ref === undefined)
            return [];
        const list = runnerOf(ref.list);
        if (list !== undefined && listed.has(list))
            return [];
        const description = list === undefined ? 'is no command' : list.description;
        const message = `${shell.name} ${runner.name} takes a key of the list that ${description}, and ${shell.name} does not list it`;
        return [declaration.issue(message)];
    }));
}
// A command no tool lists has no words yet, so the issue names what it does.
function afterIssues(shell) {
    const listed = runnersIn(shell.commands);
    return shell.next
        .flatMap(after => followsOf(after)?.commands ?? [])
        .map(command => runnerOf(command))
        .filter(runner => runner === undefined || listed.has(runner) === false)
        .map(runner => {
        const description = runner === undefined ? 'is no command' : runner.description;
        const message = `an after names a command that ${description}, and ${shell.name} does not list it`;
        return declaration.issue(message);
    });
}

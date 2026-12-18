/**
 * The setup of a tool that the compiler cannot see, checked at the start of every call.
 *
 * setupIssues: one DECLARATION issue per mistake of the setup.
 *
 * The function of an after for a code gets nothing, so its steps are checked here, before any
 * call. Every other step is made in a function that a call runs, such as `next`, so the answer
 * checks it when it writes the step out.
 *
 * A remote the tool does not list shows only at its first request: a remote is a value of the
 * author's files, and nothing tells which of them a command reads before it runs. The remote of
 * an inFile is the exception: the field names it.
 *
 * @example const [wrong, ...more] = setupIssues(spec, around.network, around.disk);
 */
import { ADX_OPTIONS, aftersMade, declarationIssues, followsOf, isWord, optionName, runnerOf, runnersIn, stepsOfAfter, UNDECLARED, } from '#command';
import { codesMade, declaration, factsOf, isId, isObject, Issue, isStep, keysOf, nameIssue, partsOfStep, schemasIn, takesOtherKeys, unknownKindsIn, } from '#core';
import { descriptionOf, fixedIssue, isReadOnly, isUnnamed, locationIssue, markerIssue, readOnlyIssue, remoteOf, rootOptions, rootsOf, writtenRoot, } from '#files';
import * as program from '#program';
import * as remote from '#remote';
import { schemaNameOf } from '#steps';
import { kindIssues } from '#stored';
import { refOf } from '#values';
import { detailsOf } from "./detail.js";
import { SCHEMA_COMMAND, SKILL_NAME, VERSION_OPTION } from "./limits.js";
import { ADX_CODES, knows } from "./schema.js";
/**
 * One DECLARATION issue per mistake of the setup that the compiler cannot see.
 *
 * The mistakes: in the command table, per command an `after`, a keyOf or a detailOf names that
 * the tool does not list, per `after` of the tool that it does not list in `next`, per `after`
 * for a code made in the process, listed or not, whose function answers no list of steps or a
 * step that command.step(), schema.step() or step() did not make, per
 * step of an `after` for a code that names a command the tool does not list, no command, or a
 * name `schema` does not know, for a command or a group named
 * `schema`, per name of `schemas` that is no word or has the word of a command, per list whose
 * pages or detail command do not fit, per effect with `apply` and no `apply.verify`, per effect
 * whose `apply.output`, or whose `plan.output` beside it, is no z.object(), per key an effect
 * declares in both `plan.output` and `apply.output`, per effect whose `apply.output`, or whose
 * `plan.output` beside `apply`, takes other keys, per effect with `apply` and no `apply.output`,
 * per read without `output`, per effect without `plan.output`, per list without `item`, per id()
 * field without a source, per place where an example fails the input of its command, per remote
 * whose own URL or token cannot work, per program whose declaration lacks a part or has one
 * without its form, per stored kind whose versions do not run from the newest down or whose format
 * has a field `version`, for a skill whose name has not the form of one, per code made in two
 * ways, under a name of adx or without the form of a code, and per name of the tool, a root, a
 * stored kind or a variable without its form, or a root named like an option of adx, per root
 * without a `description`, per place of an input or of `schemas` whose kind of schema the walks
 * for unknown keys and line breaks cannot look into, per such place of an `output`, `item`,
 * `plan.output` or `apply.output`, per path field of an input without its `label`, and per root
 * whose `readOnly` is no boolean and per file to write into a root that only reads, and per file
 * field whose remote the tool does not list or is not public.
 *
 * @param spec - what the call reads of the tool
 * @param network - the parser of the call, which reads each URL as its requests would
 * @param disk - the disk of the call, which turns the file URL of a root into its path as a use does
 */
export function setupIssues(spec, network, disk) {
    return [
        ...declarationIssues(spec.commands),
        ...afterIssues(spec),
        ...unlistedAfterIssues(spec),
        ...refIssues(spec),
        ...schemaIssues(spec),
        ...schemaNameIssues(spec),
        ...listIssues(spec),
        ...verifyIssues(spec),
        ...applyIssues(spec),
        ...outputIssues(spec),
        ...idIssues(spec),
        ...spec.remotes.flatMap(one => remote.setupIssuesOf(one, network)),
        ...spec.programs.flatMap(program.setupIssuesOf),
        ...spec.stored.flatMap(kindIssues),
        ...skillIssues(spec),
        ...codeIssues(),
        ...nameIssues(spec),
        ...schemaKindIssues(spec),
        ...unnamedPathIssues(spec),
        ...readOnlyIssues(spec, disk),
        ...unlistedRootIssues(spec),
        ...remoteFieldIssues(spec),
    ];
}
// An allow-list: an inFile that takes an address reads it only through a public remote of the
// tool. A server remote passed where the types do not look, such as from an untyped tool, has a
// get of a path, never of a URL.
function remoteFieldIssues(spec) {
    return [...runnersIn(spec.commands)].flatMap(runner => schemasIn(runner.input).flatMap(({ schema, below }) => {
        const fieldRemote = remoteOf(schema);
        if (fieldRemote === undefined)
            return [];
        const field = `${spec.name} ${runner.name} has a file field at ${below.join('.') || 'its top'} that reads the remote ${remote.nameOf(fieldRemote) ?? 'that no remote() made'}`;
        return [
            ...(spec.remotes.includes(fieldRemote)
                ? []
                : [`${field}, which is not in the remotes of ${spec.name}`]),
            ...(remote.serverOf(fieldRemote)?.public === true ? [] : [`${field}, which is not public`]),
        ].map(message => declaration.issue(message));
    }));
}
// An allow-list: a field of several roots takes only roots of the tool. The path lies in one of
// them, so each must have a directory; one root of a field is refused where it is used.
function unlistedRootIssues(spec) {
    return [...runnersIn(spec.commands)].flatMap(runner => schemasIn(runner.input).flatMap(({ schema, below }) => {
        const roots = rootsOf(schema);
        if (roots.length < 2)
            return [];
        const at = below.join('.') || 'its top';
        return roots
            .filter(root => spec.roots.includes(root) === false)
            .map(root => declaration.issue(`${spec.name} ${runner.name} has a path field at ${at} in the root ${root.name}, which is not in the roots of ${spec.name}`));
    }));
}
// A root that only reads takes no write, so a field that names a file to write there could
// never pass; the plan refuses such a write too, for a file the handler names.
function readOnlyIssues(spec, disk) {
    const fields = [...runnersIn(spec.commands)].flatMap(runner => schemasIn(runner.input).flatMap(({ schema, below }) => {
        const root = writtenRoot(schema);
        if (root === undefined || isReadOnly(root) === false)
            return [];
        const at = below.join('.') || 'its top';
        return [
            declaration.issue(`${spec.name} ${runner.name} has a file to write at ${at} in the root ${root.name}, which only reads`),
        ];
    }));
    const roots = spec.roots.flatMap(root => [
        readOnlyIssue(root),
        fixedIssue(root, disk),
        markerIssue(root),
        locationIssue(root),
    ]);
    return [...roots.filter(issue => issue !== undefined), ...fields];
}
// adx names a file by its label in every issue of it, so a path field must have one.
function unnamedPathIssues(spec) {
    return [...runnersIn(spec.commands)].flatMap(runner => schemasIn(runner.input)
        .filter(({ schema }) => isUnnamed(schema))
        .map(({ below }) => declaration.issue(`${spec.name} ${runner.name} has a path field at ${below.join('.') || 'its top'} without label`)));
}
// The input of each command and each schema is walked for unknown keys and line breaks, and the
// schema of each result for unknown keys, so a kind the walk cannot look into is refused here,
// before any value reaches it.
function schemaKindIssues(spec) {
    const runners = [...runnersIn(spec.commands)];
    const schemas = [
        ...runners.map(runner => ({ about: `${spec.name} ${runner.name}`, schema: runner.input })),
        ...Object.entries(spec.schemas).map(([name, schema]) => ({
            about: `the schema ${name}`,
            schema,
        })),
    ];
    const taken = schemas.flatMap(({ about, schema }) => unknownKindsIn(schema).map(({ below, kind }) => declaration.issue(`${about} takes a ${kind} at ${below.join('.') || 'its top'}, which adx cannot check for unknown keys and line breaks`)));
    const answered = runners.flatMap(runner => {
        const { output, item, plan, apply } = runner.spec;
        const declared = { output, item, 'plan.output': plan?.output, 'apply.output': apply?.output };
        return Object.entries(declared).flatMap(([property, schema]) => {
            if (schema === undefined)
                return [];
            return unknownKindsIn(schema).map(({ below, kind }) => declaration.issue(`${spec.name} ${runner.name} answers a ${kind} at ${below.join('.') || 'its top'} of its ${property}, which adx cannot check for unknown keys`));
        });
    });
    return [...taken, ...answered];
}
/** The options a root option would hide: those adx gives a command, and the tool's own. */
const TAKEN = new Set([...ADX_OPTIONS, VERSION_OPTION]);
// The names end up in paths, command lines and answers, so each keeps to its form.
function nameIssues(spec) {
    const variables = [
        ...rootOptions(spec.roots).flatMap(({ variable }) => variable ?? []),
        ...spec.remotes.flatMap(remote.variablesOf).map(({ variable }) => variable),
    ];
    // A call without a command line takes a moved root as a field beside dryRun, the field of
    // --dry-run, so a root named like an option of adx or like its field is refused, as clashes()
    // refuses such a field.
    const taken = spec.roots
        .filter(root => TAKEN.has(root.name) || TAKEN.has(optionName(root.name)))
        .map(root => declaration.issue(`the root ${root.name} has the name of an option of adx, or of its field`));
    // `schema` says what each root holds, as it says what each command does.
    const unsaid = spec.roots
        .filter(root => descriptionOf(root) === undefined)
        .map(root => declaration.issue(`the root ${root.name} has no description`));
    return [
        nameIssue('tool', spec.name),
        nameIssue('version', spec.version),
        ...spec.roots.map(root => nameIssue('root', root.name)),
        ...spec.stored.map(kind => nameIssue('kind', kind.name)),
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
function idIssues(spec) {
    return [...runnersIn(spec.commands)].flatMap(runner => runner
        .fields()
        .filter(({ field }) => isId(runner.input.shape[field]) && runner.sourceOf(field) === undefined)
        .map(({ field }) => declaration.issue(`${spec.name} ${runner.name} has the id field ${field}, and no source in values lists its values`)));
}
// After a failed send only the verify can show what the call left.
function verifyIssues(spec) {
    return [...runnersIn(spec.commands)]
        .filter(runner => runner.spec.apply !== undefined && runner.spec.apply?.verify === undefined)
        .map(runner => declaration.issue(`${spec.name} ${runner.name} has apply and no apply.verify, the call that shows what it left`));
}
// apply.output declares what apply adds, and its fields join those of plan's object into one
// answer, so a field stands in one of the two. Each check stands alone, so one start names every
// mistake.
function applyIssues(spec) {
    return [...runnersIn(spec.commands)]
        .flatMap(runner => {
        const { plan, apply } = runner.spec;
        if (apply === undefined)
            return [];
        const name = `${spec.name} ${runner.name}`;
        const output = plan?.output;
        const added = apply?.output;
        const object = output !== undefined && isObject(output) ? output : undefined;
        // the real answer joins both, so a key apply.output does not name could replace a checked
        // field of plan.output, which the check of a key in both cannot see
        const open = added !== undefined && isObject(added) && takesOtherKeys(added);
        // no field of an apply.output that is no z.object() is known; the type refuses it, so this is
        // the check for a tool without types, whose apply.output the type never saw
        const unknown = added !== undefined && isObject(added) === false;
        // an effect without plan.output, possible without types, gets its one issue from
        // outputIssues
        const unjoinable = added !== undefined && output !== undefined && object === undefined;
        // a key plan.output does not name could be one of apply.output with another type: the dry
        // run would answer it so, and only the real run replaces it
        const wide = object !== undefined && takesOtherKeys(object);
        const addedKeys = added === undefined ? [] : keysOf(added);
        const both = added !== undefined && object !== undefined
            ? keysOf(object).filter(key => addedKeys.includes(key))
            : [];
        return [
            ...(open
                ? [
                    `${name} declares other fields in apply.output, which join those of plan.output into one answer`,
                ]
                : []),
            ...(added === undefined ? [`${name} ${UNDECLARED['apply.output']}`] : []),
            ...(unknown
                ? [
                    `${name} has apply.output, and it is no z.object(), whose fields join those of plan.output`,
                ]
                : []),
            ...(unjoinable
                ? [
                    `${name} has apply.output, and its plan.output is no z.object(), which apply's fields join`,
                ]
                : []),
            ...(wide
                ? [
                    `${name} declares other fields in plan.output beside apply, which join those of apply.output into one answer`,
                ]
                : []),
            ...both.map(key => `${name} declares ${key} in plan.output and in apply.output, which join into one answer`),
        ];
    })
        .map(message => declaration.issue(message));
}
// adx refuses every answer of a command that declares no schema of it, so without this check
// the tool would start with a command each call of which is a bug.
function outputIssues(spec) {
    return [...runnersIn(spec.commands)].flatMap(runner => {
        const { kind, spec: declared } = runner;
        // what the run answers: of a list its item, of an effect plan.output, of a read its output
        const [property, schema] = kind === 'list'
            ? ['item', declared.item]
            : kind === 'effect'
                ? ['plan.output', declared.plan?.output]
                : ['output', declared.output];
        return schema === undefined
            ? [declaration.issue(`${spec.name} ${runner.name} ${UNDECLARED[property]}`)]
            : [];
    });
}
// A page of no whole number of items never ends. An outline that hides a field needs the one
// command that shows an item in full, and two such commands leave the step after a page to the
// order of the table.
function listIssues(spec) {
    const lists = [...runnersIn(spec.commands)].filter(runner => runner.kind === 'list');
    return lists.flatMap(list => {
        const name = `${spec.name} ${list.name}`;
        const size = list.pageSize();
        const sized = Number.isSafeInteger(size) && size > 0;
        const details = detailsOf(spec, list).map(({ target }) => `${spec.name} ${target.name}`);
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
function schemaIssues(spec) {
    if (Object.hasOwn(spec.commands, SCHEMA_COMMAND) === false)
        return [];
    const message = `${spec.name} lists a command or a group ${SCHEMA_COMMAND}, and adx's own ${spec.name} ${SCHEMA_COMMAND} hides it: rename it`;
    return [declaration.issue(message)];
}
// `schema <word>` names a schema or a command; a group may share its word, and the schema wins.
function schemaNameIssues(spec) {
    return Object.keys(spec.schemas).flatMap(name => {
        if (isWord(name) === false) {
            const message = `the schema ${JSON.stringify(name)} is no word of letters, digits and -`;
            return [declaration.issue(message)];
        }
        const entry = Object.hasOwn(spec.commands, name) ? spec.commands[name] : undefined;
        if (entry === undefined || runnerOf(entry) === undefined)
            return [];
        return [
            declaration.issue(`the schema ${name} has the word of the command ${spec.name} ${name}`),
        ];
    });
}
// A key of a list no tool lists names no call that lists the keys.
function refIssues(spec) {
    const listed = runnersIn(spec.commands);
    return [...listed].flatMap(runner => runner.fields().flatMap(({ field }) => {
        const source = runner.sourceOf(field);
        const ref = source === undefined ? undefined : refOf(source);
        if (ref === undefined)
            return [];
        const list = runnerOf(ref.list);
        if (list !== undefined && listed.has(list))
            return [];
        const description = list === undefined ? 'is no command' : list.description;
        const message = `${spec.name} ${runner.name} takes a key of the list that ${description}, and ${spec.name} does not list it`;
        return [declaration.issue(message)];
    }));
}
// A command no tool lists has no words yet, so the issue names what it does. Several after for
// one code follow in the order of next, as for a command.
function afterIssues(spec) {
    const listed = runnersIn(spec.commands);
    const follows = spec.next.flatMap(after => followsOf(after) ?? []);
    const commands = follows
        .flatMap(({ commands }) => commands)
        .map(command => runnerOf(command))
        .filter(runner => runner === undefined || listed.has(runner) === false)
        .map(runner => {
        const description = runner === undefined ? 'is no command' : runner.description;
        const message = `an after names a command that ${description}, and ${spec.name} does not list it`;
        return declaration.issue(message);
    });
    const steps = follows.flatMap(one => {
        const [first] = one.codes;
        if (first === undefined)
            return [];
        const answered = stepsOfAfter(one, spec.name);
        if (answered instanceof Issue)
            return [answered];
        return answered.map(step => codeStepIssue(spec, first, step));
    });
    return [...commands, ...steps.filter(issue => issue !== undefined)];
}
// An after does nothing until its tool lists it in next. One for commands belongs to the tool that
// lists a command it follows, and is named by the first such command, so the line is this tool's
// even when an earlier command of the list stands in another tool. One for a code belongs to the
// tool that lists a command one of its steps names, and is named by its first code; one whose
// steps name no command belongs to no tool adx can tell. The start of every tool reads each after
// for a code, so one that answers no list, or a step that command.step(), schema.step() or step()
// did not make, refuses every tool of the process, as a throw of its function does through the
// one $try of the call.
function unlistedAfterIssues(spec) {
    const own = listsCommand(spec);
    const unlisted = (about) => declaration.issue(`an after for ${about} is made, and ${spec.name} does not list it in next`);
    return aftersMade()
        .filter(made => spec.next.includes(made) === false)
        .flatMap(made => followsOf(made) ?? [])
        .flatMap(follows => {
        const [code] = follows.codes;
        if (code === undefined) {
            const runner = follows.commands.map(command => runnerOf(command)).find(own);
            return runner === undefined ? [] : [unlisted(`${spec.name} ${runner.name}`)];
        }
        const steps = stepsOfAfter(follows, spec.name);
        if (steps instanceof Issue)
            return [steps];
        const unmade = steps
            .filter(step => isStep(step) === false)
            .flatMap(step => codeStepIssue(spec, code, step) ?? []);
        const names = steps.some(step => isStep(step) && own(partsOfStep(step)?.target));
        return names ? [...unmade, unlisted(code)] : unmade;
    });
}
// Whether the tool lists a command, the runner of an after's command or the target of a step,
// compared by identity, since the type of a target is no Runner.
const listsCommand = (spec) => {
    const listed = [...runnersIn(spec.commands)];
    return (command) => listed.some(runner => runner === command);
};
// The issues of a code need a command: a step from step() names none. An after for several codes
// is named by the first, which finds the call in the author's code.
function codeStepIssue(spec, code, step) {
    const about = `the after for ${code}`;
    if (isStep(step) === false) {
        const message = `a step of ${about} was not made by command.step(), schema.step() or step()`;
        return declaration.issue(message);
    }
    const target = partsOfStep(step)?.target;
    const name = schemaNameOf(step);
    if (target !== undefined) {
        if (listsCommand(spec)(target))
            return undefined;
        const message = `${about} names the command that ${target.description}, and ${spec.name} does not list it`;
        return declaration.issue(message);
    }
    if (name === undefined)
        return declaration.issue(`${about} names no command`);
    if (name === '' || knows(spec)(name))
        return undefined;
    return declaration.issue(`${about} names ${spec.name} schema ${name}, and schema knows no ${name}`);
}

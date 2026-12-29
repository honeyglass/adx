import { ADX_OPTIONS, aftersMade, declarationIssues, followsOf, isWord, optionName, runnerOf, runnersIn, stepsOfAfter, MISSING_SCHEMAS, } from '#command';
import { codesMade, declaration, factsOf, isId, isObject, Issue, isStep, keysOf, nameIssue, otherVersionIssue, partsOfStep, SCHEMA_COMMAND, schemaNameOf, schemasIn, takesOtherKeys, unknownKindsIn, unmadeStepIssue, } from '#core';
import { descriptionOf, fixedIssue, isReadOnly, isUnnamed, locationIssue, markerIssue, readOnlyIssue, remoteOf, rootOptions, rootsOf, writtenRoot, } from '#files';
import * as program from '#program';
import * as remote from '#remote';
import { formatsOf, kindIssues } from '#stored';
import { refOf } from '#values';
import { detailsOf } from "./detail.js";
import { SKILL_NAME, VERSION_OPTION } from "./limits.js";
import { ADX_CODES, knows } from "./schema.js";
export function setupIssues(spec, network, disk) {
    const others = otherVersionIssues(spec);
    if (others.length > 0)
        return others;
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
function unnamedPathIssues(spec) {
    return [...runnersIn(spec.commands)].flatMap(runner => schemasIn(runner.input)
        .filter(({ schema }) => isUnnamed(schema))
        .map(({ below }) => declaration.issue(`${spec.name} ${runner.name} has a path field at ${below.join('.') || 'its top'} without label`)));
}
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
    const answered = runners.flatMap(runner => runner
        .outputs()
        .flatMap(([property, schema]) => unknownKindsIn(schema).map(({ below, kind }) => declaration.issue(`${spec.name} ${runner.name} answers a ${kind} at ${below.join('.') || 'its top'} of its ${property}, which adx cannot check for unknown keys`))));
    return [...taken, ...answered];
}
function otherVersionIssues(spec) {
    const ofCommands = [...runnersIn(spec.commands)].flatMap(runner => runner.otherVersionIssues(`${spec.name} ${runner.name}`));
    const listed = Object.entries(spec.schemas).map(([name, schema]) => otherVersionIssue(`the schema ${name}`, schema, undefined));
    const kept = spec.stored.flatMap(kind => formatsOf(kind).map(({ version, schema }) => otherVersionIssue(`version ${version} of the stored kind ${kind.name}`, schema, undefined)));
    return [...ofCommands, ...listed, ...kept].filter(issue => issue !== undefined);
}
const TAKEN = new Set([...ADX_OPTIONS, VERSION_OPTION]);
function nameIssues(spec) {
    const variables = [
        ...rootOptions(spec.roots).flatMap(({ variable }) => variable ?? []),
        ...spec.remotes.flatMap(remote.variablesOf).map(({ variable }) => variable),
    ];
    const taken = spec.roots
        .filter(root => TAKEN.has(root.name) || TAKEN.has(optionName(root.name)))
        .map(root => declaration.issue(`the root ${root.name} has the name of an option of adx, or of its field`));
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
function skillIssues({ skill }) {
    if (skill === undefined || SKILL_NAME.test(skill))
        return [];
    const message = `the skill ${JSON.stringify(skill)} is no name of lowercase letters, digits and -, of at most 64 characters`;
    return [declaration.issue(message)];
}
function idIssues(spec) {
    return [...runnersIn(spec.commands)].flatMap(runner => runner
        .fields()
        .filter(({ field }) => isId(runner.input.shape[field]) && runner.sourceOf(field) === undefined)
        .map(({ field }) => declaration.issue(`${spec.name} ${runner.name} has the id field ${field}, and no source in values lists its values`)));
}
function verifyIssues(spec) {
    return [...runnersIn(spec.commands)]
        .filter(runner => runner.spec.apply !== undefined && runner.spec.apply?.verify === undefined)
        .map(runner => declaration.issue(`${spec.name} ${runner.name} has apply and no apply.verify, the call that shows what it left`));
}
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
        // The real answer joins both, so a key apply.output does not name could replace a checked field
        // of plan.output.
        const open = added !== undefined && isObject(added) && takesOtherKeys(added);
        const unknown = added !== undefined && isObject(added) === false;
        const unjoinable = added !== undefined && output !== undefined && object === undefined;
        // A key plan.output does not name could be one of apply.output with another type: the dry run
        // would answer it so.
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
            ...(added === undefined ? [`${name} ${MISSING_SCHEMAS['apply.output']}`] : []),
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
function outputIssues(spec) {
    return [...runnersIn(spec.commands)].flatMap(runner => {
        const { kind, spec: declared } = runner;
        const [property, schema] = kind === 'list'
            ? ['item', declared.item]
            : kind === 'effect'
                ? ['plan.output', declared.plan?.output]
                : ['output', declared.output];
        return schema === undefined
            ? [declaration.issue(`${spec.name} ${runner.name} ${MISSING_SCHEMAS[property]}`)]
            : [];
    });
}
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
function schemaIssues(spec) {
    if (Object.hasOwn(spec.commands, SCHEMA_COMMAND) === false)
        return [];
    const message = `${spec.name} lists a command or a group ${SCHEMA_COMMAND}, and adx's own ${spec.name} ${SCHEMA_COMMAND} hides it: rename it`;
    return [declaration.issue(message)];
}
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
const listsCommand = (spec) => {
    const listed = [...runnersIn(spec.commands)];
    return (command) => listed.some(runner => runner === command);
};
function codeStepIssue(spec, code, step) {
    const about = `the after for ${code}`;
    if (isStep(step) === false)
        return unmadeStepIssue(about);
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

import { $try } from '@honeyglass/utils/ts';
import { lineStep, repeatedOption, unexpectedArgument, unknownCommand, unknownOption, } from '#command';
import { answerOfError, answerOfRefused, callStep, exitCodeOf, fileNotFound, invalidInput, missingValue, NOTHING_CHANGED, refusedWith, successAnswer, withHint, writtenAnswer, } from '#core';
import { notADirectory } from '#files';
import { textOf } from '#tool';
import { checksOf } from "./checks.js";
import { CONTROL, ENV_PAIR, ADXCHECK_FIRST_STEP, REPORT_GAP, REPORT_NAME, REPORT_STATUS, SEED_PAIR, ADXCHECK_STARTED, VALUED_OPTIONS, } from "./limits.js";
import { kitVariableIssues } from "./program.js";
import { ruleLines } from "./rules.js";
export async function adxcheck(args, options = {}) {
    const tty = options.tty ?? false;
    const asked = await askedOf(args);
    if ('started' in asked) {
        const started = successAnswer(ADXCHECK_STARTED);
        const { answer } = writtenAnswer({ answer: started }, adxcheckLineStep);
        return printed({ ...answer, next: [ADXCHECK_FIRST_STEP] }, tty);
    }
    if ('issues' in asked)
        return refusal(asked.issues, formOf(asked.form, tty));
    const text = formOf(asked.form, tty);
    const { data, error } = await $try(() => linesOf(asked));
    if (error !== null)
        return written(answerOfError(error), text);
    const broken = data.filter(line => line.status === 'not met');
    if (asked.mode === 'run' && broken.length > 0) {
        const { ruleNotMet } = await import("./issues.js");
        // Not the failed call: it would run the real tool, with the real home and network.
        const again = callStep('checks the tool again', ['adxcheck', ...args]);
        return refusal(broken.map(line => issueOf(line, again, ruleNotMet)), text);
    }
    const rules = data.map(({ rule, status, reason }) => ({
        rule,
        status,
        ...(reason === undefined ? {} : { reason }),
    }));
    return written({ answer: successAnswer({ rules }) }, text, () => reportOf(data));
}
async function askedOf(args) {
    const cut = args.indexOf('--');
    const words = cut === -1 ? [] : args.slice(cut + 1);
    const before = cut === -1 ? args : args.slice(0, cut);
    if (before.length === 0 || before.includes('--help'))
        return { started: true };
    const [mode, ...options] = before;
    const read = await optionsOf(options);
    const issues = [...modeIssues(mode), ...read.issues];
    if (words.length === 0) {
        const message = `adxcheck ${mode ?? 'report'} needs the command line of the tool after --`;
        issues.push(invalidInput.at('command', message));
    }
    if (issues.length > 0 || (mode !== 'report' && mode !== 'run'))
        return { issues, form: read.form };
    return { mode, samples: read.samples, words, form: read.form };
}
function modeIssues(mode) {
    if (mode === 'report' || mode === 'run')
        return [];
    return [unknownCommand.issue(`adxcheck has no command ${mode ?? ''}: it takes report or run`)];
}
async function optionsOf(options) {
    const issues = [];
    const env = new Map();
    const seed = new Map();
    const once = {};
    let at = 0;
    while (at < options.length) {
        const word = options[at] ?? '';
        at += 1;
        if (word.startsWith('--') === false) {
            issues.push(unexpectedArgument.issue(`adxcheck takes no argument ${word} before --`));
            continue;
        }
        const [name = '', inline] = word.slice(2).split(/=(.*)/s);
        const next = options[at];
        const taken = inline === undefined && next !== undefined && next.startsWith('--') === false;
        const value = inline ?? (taken ? next : undefined);
        if (taken)
            at += 1;
        issues.push(...optionIssues(name, value, { env, seed, once }));
    }
    const variables = Object.fromEntries(env);
    const seedDirectoryIssues = await Promise.all([...seed.values()].map(directoryIssues));
    issues.push(...kitVariableIssues(variables), ...seedDirectoryIssues.flat());
    const samples = {
        env: variables,
        ...(seed.size === 0 ? {} : { seed: Object.fromEntries(seed) }),
        ...(once['skill-file'] === undefined ? {} : { skillFile: once['skill-file'] }),
    };
    const form = once.output === 'text' || once.output === 'json' ? once.output : undefined;
    return { issues, samples, form };
}
function optionIssues(name, value, into) {
    if (VALUED_OPTIONS.includes(name) === false)
        return [unknownOption.at(name, `adxcheck has no option --${name}`)];
    if (value === undefined)
        return [missingValue.at(name, `--${name} needs a value`)];
    if (name === 'env')
        return envIssues(value, into.env);
    if (name === 'seed')
        return seedIssues(value, into.seed);
    if (name === 'output' && value !== 'text' && value !== 'json')
        return [invalidInput.at('output', `--output takes text or json, and ${value} is neither`)];
    if (Object.hasOwn(into.once, name))
        return [repeatedOption.at(name, `--${name} came twice`)];
    into.once[name] = value;
    return [];
}
function envIssues(value, env) {
    const [, variable, text] = ENV_PAIR.exec(value) ?? [];
    if (variable === undefined || text === undefined)
        return [invalidInput.at('env', `--env takes NAME=value, and ${value} is none`)];
    if (env.has(variable))
        return [repeatedOption.at('env', `--env gives ${variable} twice`)];
    env.set(variable, text);
    return [];
}
function seedIssues(value, seed) {
    const [, root, directory] = SEED_PAIR.exec(value) ?? [];
    if (root === undefined || directory === undefined)
        return [invalidInput.at('seed', `--seed takes ROOT=directory, and ${value} is none`)];
    if (seed.has(root))
        return [repeatedOption.at('seed', `--seed gives ${root} twice`)];
    seed.set(root, directory);
    return [];
}
async function directoryIssues(seed) {
    const node = await import('#node');
    const real = node.disk.real(seed);
    if (real === undefined)
        return [fileNotFound.at('seed', `the seed ${seed} is not there`)];
    if (node.disk.entry(real) === 'directory')
        return [];
    return [notADirectory.at('seed', `the seed ${seed} is no directory`)];
}
async function linesOf(asked) {
    const cleanups = [];
    const cleanup = { after: run => cleanups.push(run) };
    const { data, error } = await $try(async () => {
        const outcomes = new Map();
        for (const check of await checksOf(cleanup, asked.words, asked.samples))
            outcomes.set(check.name, await check.outcome());
        return outcomes;
    });
    for (const run of cleanups)
        run();
    if (error !== null)
        throw error;
    return ruleLines(withSkillFile(data, asked.samples));
}
function withSkillFile(outcomes, samples) {
    const skill = outcomes.get('agent skill');
    if (samples.skillFile !== undefined || skill?.subject !== true)
        return outcomes;
    return new Map([...outcomes, ['agent skill', { subject: true, todo: 'pass --skill-file' }]]);
}
function issueOf({ rule, reason, finding, next }, again, ruleNotMet) {
    const issue = withHint(ruleNotMet.issue(`${rule}: ${finding ?? reason ?? ''}`), next ?? '');
    return issue.next(again);
}
function reportOf(lines) {
    const width = Math.max(REPORT_NAME, ...lines.map(({ rule }) => rule.length + REPORT_GAP));
    const rows = lines.map(({ rule, status, reason }) => {
        const shown = reason?.replace(CONTROL, escapedChar);
        return shown === undefined
            ? `${rule.padEnd(width)}${status}`
            : `${rule.padEnd(width)}${status.padEnd(REPORT_STATUS)}${shown}`;
    });
    return `${rows.join('\n')}\n`;
}
const escapedChar = (char) => `\\u{${(char.codePointAt(0) ?? 0).toString(16)}}`;
const formOf = (form, tty) => (form === undefined ? tty : form === 'text');
function refusal(issues, text) {
    const [first, ...rest] = issues;
    if (first === undefined)
        return { exitCode: 0, stdout: '', stderr: '' };
    return written(answerOfRefused(refusedWith([first, ...rest], NOTHING_CHANGED)), text);
}
const adxcheckLineStep = (step) => lineStep(step, 'adxcheck');
function written(answered, text, shown) {
    const { answer, err } = writtenAnswer(answered, adxcheckLineStep);
    return { ...printed(answer, text, shown), stderr: err };
}
const printed = (answer, text, shown) => ({
    exitCode: exitCodeOf(answer),
    stdout: text ? textOf(answer, shown) : `${JSON.stringify(answer)}\n`,
    stderr: '',
});

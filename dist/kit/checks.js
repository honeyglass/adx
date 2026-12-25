import { specOf } from '#tool';
import { toolCaller } from "./caller.js";
import { storedFindings } from "./checks.kept.js";
import { packageDirectory } from "./checks.package.js";
import { countOf, PROBES, quotedNames } from "./checks.probes.js";
import { Probing } from "./probing.js";
import { programCaller } from "./program.js";
import { skillFailure } from "./checks.skill.js";
import { STORED_FAILURE } from "./limits.js";
export async function checksOf(t, target, samples) {
    const caller = 'main' in target ? await toolCaller(target, samples) : await programCaller(t, target, samples);
    const probing = new Probing(caller);
    const known = await probing.known();
    const spec = 'main' in target ? specOf(target) : undefined;
    return [
        ...PROBES.map(probe => ({
            name: probe.name,
            outcome: () => probed(probe, probing, known),
        })),
        { name: 'agent skill', outcome: () => skillOutcome(spec, known, samples) },
        { name: 'stored data', outcome: () => storedOutcome(spec) },
    ];
}
async function probed(probe, probing, known) {
    const before = probing.calls.length;
    const findings = await probe.findings(probing, known);
    const reason = `${findings.length} of the probed calls did not meet ${probe.name}`;
    const [first = ''] = findings;
    if (findings.length > 0) {
        const call = callOf(probing, first);
        const failed = { next: probe.next, reason, findings };
        return { failed: call === undefined ? failed : { ...failed, call } };
    }
    const idle = probe.idle?.(known);
    const own = probe.calls?.(probing) ?? ownSince(probing, before);
    const unreached = own.filter(called => probing.unreached(called) !== undefined);
    const todo = [
        probe.unprobed?.(probing, known),
        unreached.length === 0 ? undefined : unreachedReason(probing, unreached.length),
        probe.example === true && known.unexampled.length > 0
            ? `not probed without an example: ${known.unexampled.join(', ')}`
            : undefined,
    ].filter(part => part !== undefined);
    return {
        ...(todo.length === 0 ? {} : { todo: todo.join('; ') }),
        ...(idle === undefined ? {} : { idle }),
    };
}
function callOf(probing, finding) {
    const lines = probing.calls.map(called => ({ line: probing.line(called), called }));
    const shown = lines.filter(({ line }) => finding === line || finding.startsWith(`${line} `));
    const [longest] = shown.sort((a, b) => b.line.length - a.line.length);
    return longest === undefined ? undefined : probing.wordsOf(longest.called);
}
const unreachedReason = (probing, count) => `${countOf(count)} reached ${quotedNames(probing.closed)}, which no mock stands for`;
const ownSince = (probing, before) => probing.calls.slice(before).filter(called => probing.namedCalls.includes(called) === false);
async function skillOutcome(spec, known, samples) {
    const skill = spec === undefined ? known.skill : spec.skill;
    if (skill === undefined)
        return { subject: false };
    const failure = await skillFailure(skill, samples.skillFile);
    return failure === undefined ? { subject: true } : { subject: true, failed: failure };
}
async function storedOutcome(spec) {
    if (spec === undefined)
        return { todo: 'only conformance with the tool reads the stored schemas' };
    if (spec.stored.length === 0)
        return { subject: false };
    const directory = packageDirectory();
    if (directory === undefined)
        return { subject: true, todo: 'the directory of package.json is not known yet' };
    const findings = await storedFindings(directory, spec.stored);
    return findings.length === 0
        ? { subject: true }
        : { subject: true, failed: { ...STORED_FAILURE, findings } };
}

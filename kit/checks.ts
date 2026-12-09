/**
 * The checks of conformance, each with the outcome it finds, so a test and a report read the same.
 *
 * Check, checksOf: one check by its name, and every check of a tool or a command line.
 *
 * Both targets run the same probes, each call in a fresh scratch directory with the seed copied in
 * and the mocks in place of the servers. A probe whose calls broke its rule fails with one
 * finding per call. The agent skill is the SKILL.md that samples.skillFile names, found by its
 * name in a scratch home; a tool that names a skill and no such file fails the check, since a
 * todo would pass. A program names its skill in its start answer. The stored data lies next to
 * the tool's package.json, which comes from packageDirectory() alone; while it is not known, its
 * check is a todo. A program does not show its stored schemas, so the kit checks them only in the
 * process.
 *
 * @example for (const check of await checksOf(t, hello, samples)) await check.outcome();
 */
import { specOf } from '#tool';
import type { Shell, Tool } from '#tool';
import { toolCaller } from './caller.ts';
import type { Cleanup } from './caller.ts';
import { storedFindings } from './checks.kept.ts';
import { packageDirectory } from './checks.package.ts';
import { countOf, PROBES, quotedNames } from './checks.probes.ts';
import type { Probe } from './checks.probes.ts';
import { Probing } from './probing.ts';
import type { Known } from './probing.ts';
import { programCaller } from './program.ts';
import type { Outcome } from './rules.ts';
import type { Samples } from './run.ts';
import { skillFailure } from './checks.skill.ts';

export type Check = { name: string; outcome: () => Promise<Outcome> };

/**
 * @param t - what closes the servers of the mocks when the check ends, such as the test
 * @param target - the tool tool() made, or the command line that starts it
 * @param samples - the variables, the seed and the mocks every call gets
 * @returns the checks in the order they run; each probe calls only when its outcome is asked
 * @throws a fix RefusalError when the target cannot be probed
 */
export async function checksOf(
  t: Cleanup,
  target: Tool | readonly string[],
  samples: Samples,
): Promise<Check[]> {
  const caller =
    'main' in target ? await toolCaller(target, samples) : await programCaller(t, target, samples);
  const probing = new Probing(caller);
  const known = await probing.known();
  const shell = 'main' in target ? specOf(target) : undefined;
  return [
    ...PROBES.map(probe => ({
      name: probe.name,
      outcome: () => probed(probe, probing, known),
    })),
    { name: 'agent skill', outcome: () => skillOutcome(shell, known, samples) },
    { name: 'stored data', outcome: () => storedOutcome(shell) },
  ];
}

async function probed(probe: Probe, probing: Probing, known: Known): Promise<Outcome> {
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

// A finding begins with the call that showed it, as an agent would type it; the longest such
// call wins, since one call can begin another.
function callOf(probing: Probing, finding: string) {
  const lines = probing.calls.map(called => ({ line: probing.line(called), called }));
  const shown = lines.filter(({ line }) => finding === line || finding.startsWith(`${line} `));
  const [longest] = shown.sort((a, b) => b.line.length - a.line.length);
  return longest === undefined ? undefined : probing.wordsOf(longest.called);
}

const unreachedReason = (probing: Probing, count: number) =>
  `${countOf(count)} reached ${quotedNames(probing.closed)}, which no mock stands for`;

// The calls a probe made itself since it began: no command an answer named, which ran in its turn.
const ownSince = (probing: Probing, before: number) =>
  probing.calls.slice(before).filter(called => probing.namedCalls.includes(called) === false);

// A program names its skill in its start answer, a tool in its spec.
async function skillOutcome(
  shell: Shell | undefined,
  known: Known,
  samples: Samples,
): Promise<Outcome> {
  const skill = shell === undefined ? known.skill : shell.skill;
  if (skill === undefined) return { subject: false };
  const failure = await skillFailure(skill, samples.skillFile);
  return failure === undefined ? { subject: true } : { subject: true, failed: failure };
}

async function storedOutcome(shell: Shell | undefined): Promise<Outcome> {
  if (shell === undefined)
    return { todo: 'only conformance with the tool reads the stored schemas' };
  if (shell.stored.length === 0) return { subject: false };
  const directory = packageDirectory();
  if (directory === undefined)
    return { subject: true, todo: 'the directory of package.json is not known yet' };
  const findings = await storedFindings(directory, shell.stored);
  return findings.length === 0
    ? { subject: true }
    : { subject: true, failed: { ...STORED, findings } };
}

const STORED = {
  reason: 'a stored schema no longer matches its fingerprint in adx.stored.json',
  next: 'raise the version of a kind whose schema changed',
};

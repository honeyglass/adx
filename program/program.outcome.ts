import {
  NOTHING_CHANGED,
  quoted,
  refusedWith,
  saidAnew,
  saidPart,
  secondsPart,
  systemRefused,
} from '#core';
import type { Code, RunBroken, RunEnded, RunResult } from '#core';
import type { Declared } from './declared.ts';
import { bug } from './runs.ts';

type Asked = { at: string; target: string; secrets: readonly string[] };

export function targetOf(declared: Declared, asked: Asked, result: RunResult): Uint8Array {
  if ('exit' in result === false) throw broken(declared, asked.at, result);
  const { label, timeout, bytes } = declared;
  const said = saidOf(result, asked.secrets);
  if (result.late) {
    const message = `${label} did not end within ${timeout} milliseconds and was stopped${said}`;
    throw refused(declared.codes.timeout, asked.at, message);
  }
  const ended =
    result.signal === null
      ? `${label} ended with exit code ${result.exit}${secondsPart(result.ms)}`
      : `${label} was ended by ${result.signal}${secondsPart(result.ms)}`;
  if (result.signal !== null || result.exit !== 0) throw failing(declared, asked.at, ended + said);
  if (result.target === 'none') {
    throw failing(declared, asked.at, `${ended} and left no file ${asked.target}${said}`);
  }
  if (result.target === 'large') {
    const left = `left a file ${asked.target} of more than ${bytes} bytes`;
    throw failing(declared, asked.at, `${ended} and ${left}${said}`);
  }
  return result.target;
}

export const missing = (declared: Declared, at: string) =>
  refused(
    declared.codes.missing,
    at,
    `${declared.label} is not installed: no program lies at ${declared.paths.join(', ')}`,
  );

export const failing = (declared: Declared, at: string, message: string, cause?: unknown) =>
  refused(declared.codes.failed, at, message, cause);

function saidOf({ err, out }: RunEnded, secrets: readonly string[]) {
  const between = err === '' || out === '' || err.endsWith('\n') ? '' : '\n';
  return saidPart(`${err}${between}${out}`, secrets) || ' and said nothing';
}

function broken(declared: Declared, at: string, result: RunBroken) {
  const { label, name } = declared;
  if ('outside' in result) {
    const who =
      'mock' in result
        ? `the mock of the program ${name} leaves a file at`
        : `a run of ${name} names`;
    return bug(
      `${who} ${quoted(result.outside)}, no place inside the directory of the run: a place is a relative path of names, without . and .., through no directory the run links in`,
    );
  }
  if ('below' in result && result.below === result.above) {
    return bug(
      `the mock of the program ${name} leaves a file that lies at the directory ${quoted(result.above)} of inputs: a mock writes no file where the run has a directory`,
    );
  }
  if ('below' in result) {
    const [below, above] = [quoted(result.below), quoted(result.above)];
    const who =
      'mock' in result
        ? `the mock of the program ${name} leaves a file where`
        : `a run of ${name} puts`;
    const lies = 'mock' in result ? ' lies' : '';
    return bug(
      `${who} ${below}${lies} below ${above}: no place of inputs or of a mock lies below another`,
    );
  }
  if ('unfit' in result) {
    const message = `${label} cannot run: the temp directory of the system lies at a path with a character adx does not write into an argument; set TMPDIR to a directory whose path holds only letters, digits, ., _, ~, - and /`;
    return refusedWith([systemRefused.issue(message).at(at)], NOTHING_CHANGED);
  }
  if ('unstarted' in result) {
    const message = `${label} did not start: spawn failed with ${result.unstarted}`;
    const cause = saidAnew(message, { syscall: 'spawn', code: result.unstarted }, result.original);
    return failing(declared, at, message, cause);
  }
  const message = `${label}: ${result.broken} failed with ${result.code}`;
  const cause = saidAnew(message, { syscall: result.broken, code: result.code }, result.original);
  return refusedWith([systemRefused.issue(message).at(at)], NOTHING_CHANGED, cause);
}

function refused(code: Code | undefined, at: string, message: string, cause?: unknown) {
  if (code === undefined) return bug(message);
  return refusedWith([code.issue(message).at(at)], NOTHING_CHANGED, cause);
}

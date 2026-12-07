/**
 * How a run ended, as the bytes it answers or the refusal it throws.
 *
 * takenOf: the bytes of `output`, or the refusal of a run that left none.
 * missing, failing: the refusal of a program at none of its paths, and of one that failed.
 *
 * A message holds its fixed parts first, the words of `label`, the exit code or the signal, the
 * timeout or the seconds, and the file that is missing, then what the program wrote, the error
 * output before the plain output, struck, cut to its end and quoted by saidPart. Each text part of
 * a value of `env` is struck out. Every refusal stands at the field of the run. A refusal a handler
 * can catch holds no path of the directory of the run: the port names every path relative to it, and a
 * system error is said anew by its step and code, the original kept apart for the answer of a bug.
 *
 * @example return takenOf(declared, { at, output, secrets }, await port.run(call));
 */
import {
  atField,
  NOTHING_CHANGED,
  quoted,
  refusedWith,
  saidAnew,
  saidPart,
  secondsPart,
  systemRefused,
} from '../core/index.ts';
import type { Code, RunBroken, RunEnded, RunResult } from '../core/index.ts';
import type { Declared } from './declared.ts';
import { bug } from './runs.ts';

/** The field of the run, its file, and each text the message strikes out. */
type Asked = { at: string; output: string; secrets: readonly string[] };

/**
 * @param declared - the program that ran
 * @param asked - where the run stands, the file it reads back, and what its message strikes out
 * @param result - what the port answered
 * @returns the bytes of the file the run left
 * @throws the refusal of the run: `failed` or `timeout` of the codes of the program,
 * SYSTEM_REFUSED for a step the system refused, DECLARATION for a place outside the directory of
 * the run or below another, which names the mock of the test when the place is one of its files
 */
export function takenOf(declared: Declared, asked: Asked, result: RunResult): Uint8Array {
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
  if (result.taken === 'none') {
    throw failing(declared, asked.at, `${ended} and left no file ${asked.output}${said}`);
  }
  if (result.taken === 'large') {
    const left = `left a file ${asked.output} of more than ${bytes} bytes`;
    throw failing(declared, asked.at, `${ended} and ${left}${said}`);
  }
  return result.taken;
}

/** @returns the refusal `missing` of a program that lies at none of its paths */
export const missing = (declared: Declared, at: string) =>
  refused(
    declared.codes.missing,
    at,
    `${declared.label} is not installed: no program lies at ${declared.paths.join(', ')}`,
  );

/** @returns the refusal `failed` of the program, with the message of what failed */
export const failing = (declared: Declared, at: string, message: string, cause?: unknown) =>
  refused(declared.codes.failed, at, message, cause);

// The error output first, then the plain output, on a line of its own; a run that wrote nothing
// says so.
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
    return refusedWith([atField(systemRefused.issue(message), [at])], NOTHING_CHANGED);
  }
  if ('unstarted' in result) {
    const message = `${label} did not start: spawn failed with ${result.unstarted}`;
    const cause = saidAnew(message, { syscall: 'spawn', code: result.unstarted }, result.original);
    return failing(declared, at, message, cause);
  }
  const message = `${label}: ${result.broken} failed with ${result.code}`;
  const cause = saidAnew(message, { syscall: result.broken, code: result.code }, result.original);
  return refusedWith([atField(systemRefused.issue(message), [at])], NOTHING_CHANGED, cause);
}

// The start checks refuse a declaration without its three codes, and so does every run.
function refused(code: Code | undefined, at: string, message: string, cause?: unknown) {
  if (code === undefined) return bug(message);
  return refusedWith([atField(code.issue(message), [at])], NOTHING_CHANGED, cause);
}

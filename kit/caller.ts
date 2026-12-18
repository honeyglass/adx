/**
 * How conformance calls a tool in the process of the test, the same way for every probe.
 *
 * Asked, Called, Session, Caller: one call a probe asks for, what it left, the scratch directory
 * that calls share, and what makes such directories.
 * Context, Cleanup: what conformance uses of the test it runs in, and the part of it a check
 * that runs outside a test, such as adxcheck, gives too.
 * toolCaller, changedIn: the caller of a tool that tool() made, and each path two snapshots of a
 * directory hold differently.
 * mockedBy, mockedPrograms, Heard: the remotes and the programs the mocks of the samples stand
 * for, by name, and what the mocks heard while a call ran.
 *
 * Each session is a fresh scratch directory with the seed copied in, and each call in it goes
 * through the same call as main(), so what a probe sees is what the program answers.
 *
 * @example const caller = await toolCaller(tracker, samples);
 */
import { RefusalError } from '@honeyglass/utils/ts';
import { MOCKS_ONLY_VARIABLE } from '#core';
import type { Surroundings } from '#core';
import * as program from '#program';
import * as remote from '#remote';
import { call, inScratch, specOf } from '#tool';
import type { ResolvedSpec, Tool } from '#tool';
import type { Samples } from './run.ts';

/** `command` names the command the probe calls, by its words, for the checks of its kind. */
export type Asked = { argv: readonly string[]; stdin?: string; command?: string };

export type Called = Asked & {
  exitCode: number | null;
  stdout: string;
  stderr: string;
  /** Each path of the scratch directory the call made, changed or removed. */
  changed: string[];
  /** Each request a mock answered, such as `POST /tickets`. */
  sent: string[];
  /** Each run a mock of a program answered, as one command line. */
  ran: string[];
};

export interface Session {
  call(asked: Asked): Promise<Called>;
}

/**
 * What conformance uses of the TestContext of node:test: a subtest per probe, a cleanup when the
 * test ends, and a todo for a probe that cannot run yet.
 */
export interface Context {
  test(name: string, run: (t: Context) => Promise<void>): Promise<unknown>;
  after(run: () => void): void;
  todo(message: string): void;
}

/** What closes the servers of the mocks when the check ends. */
export type Cleanup = Pick<Context, 'after'>;

export interface Caller {
  /** The name of each remote a mock stands for, so a request to another one is not probed. */
  readonly mocked: readonly string[];
  /** The name of each program a mock stands for, so a run of another one is not probed. */
  readonly mockedPrograms: readonly string[];
  /** The token in ADX_MOCKS_ONLY, which ends a refusal of the closed network and no other. */
  readonly closedBy: string;
  /** Runs the work in a fresh scratch directory with the seed copied in. */
  session<Returned>(work: (session: Session) => Promise<Returned>): Promise<Returned>;
  /** Which directories a call's `changed` covers, for a finding about what it changed. */
  readonly watched: string;
}

/**
 * The caller of a tool that tool() made, whose sessions note what each call left.
 *
 * A session notes what each call changed in its scratch directory and at the top of the test's
 * working directory but `.git`, where a handler that writes around adx lands, which requests
 * reached the mocks of remotes, and which runs the mocks of programs answered. What a handler
 * writes with console stands before the answer, as in the program.
 *
 * @param tool - the value tool() returned
 * @param samples - the variables, the seed and the mocks of every call
 * @throws a fix RefusalError for a tool that tool() did not make
 */
export async function toolCaller(tool: Tool, samples: Samples): Promise<Caller> {
  const spec = specOf(tool);
  if (spec === undefined) {
    throw new RefusalError({
      kind: 'fix',
      step: 'conformance',
      reason: 'the tool was not made by tool() of this adx',
      next: 'pass the value that tool() returned',
    });
  }
  const heardOf: Heard = { sent: [], ran: [] };
  const mocks = (samples.mocks ?? []).map(made =>
    'remote' in made
      ? remote.heard(made, route => heardOf.sent.push(route))
      : program.heard(made, run => heardOf.ran.push(run)),
  );
  const node = await import('#node');
  const closedBy = node.nonce();
  return {
    mocked: mockedBy(samples),
    mockedPrograms: mockedPrograms(samples),
    closedBy,
    session: work =>
      inScratch(
        spec,
        { ...samples, env: { ...samples.env, [MOCKS_ONLY_VARIABLE]: closedBy }, mocks },
        around => work(sessionIn(spec, around, heardOf)),
      ),
    watched:
      'in the process the kit watches the scratch directory and the top of the working directory of the test but .git, not the temp directory; conformance with the command line watches every directory the program gets',
  };
}

/** What the mocks heard while a call ran: the requests of remotes, and the runs of programs. */
export type Heard = { sent: string[]; ran: string[] };

// The requests and the runs of one call are those the mocks heard while it ran: calls of a
// session run one after another.
function sessionIn(spec: ResolvedSpec, around: Surroundings, heardOf: Heard): Session {
  const directory = around.confined ?? around.cwd;
  return {
    call: async asked => {
      const node = await import('#node');
      const before = node.snapshot(directory);
      const outside = node.testDirectory();
      heardOf.sent.length = 0;
      heardOf.ran.length = 0;
      const piped = asked.stdin ?? null;
      const stdin = async () => (piped === null ? null : { text: piped });
      const tokens = node.tokensOf(asked.argv);
      const ran = await node.captured(() => call(spec, { ...around, tokens, tty: false, stdin }));
      return {
        ...asked,
        exitCode: ran.data.exitCode,
        stdout: `${ran.out}${ran.data.stdout}`,
        stderr: `${ran.err}${ran.data.stderr}`,
        changed: [
          ...changedIn(before, node.snapshot(directory)),
          ...changedIn(outside, node.testDirectory()).map(
            name => `${name} in the working directory of the test`,
          ),
        ],
        sent: [...heardOf.sent],
        ran: [...heardOf.ran],
      };
    },
  };
}

/** @returns the path of each entry that is new, gone or different */
export const changedIn = (
  before: ReadonlyMap<string, string>,
  after: ReadonlyMap<string, string>,
) =>
  [...new Set([...before.keys(), ...after.keys()])].filter(
    rel => before.get(rel) !== after.get(rel),
  );

/** @returns the name of each remote the samples give a mock for */
export const mockedBy = (samples: Samples) =>
  (samples.mocks ?? []).flatMap(made =>
    'remote' in made ? (remote.nameOf(made.remote) ?? []) : [],
  );

/** @returns the name of each program the samples give a mock for */
export const mockedPrograms = (samples: Samples) =>
  (samples.mocks ?? []).flatMap(made =>
    'program' in made ? (program.declaredOf(made.program)?.name ?? []) : [],
  );

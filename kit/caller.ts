import { RefusalError } from '@honeyglass/utils/ts';
import { MOCKS_ONLY_VARIABLE } from '#core';
import type { Surroundings } from '#core';
import * as program from '#program';
import * as remote from '#remote';
import { call, inScratch, specOf } from '#tool';
import type { ResolvedSpec, Tool } from '#tool';
import type { Samples } from './run.ts';

export type Asked = { argv: readonly string[]; stdin?: string; command?: string };

export type Called = Asked & {
  exitCode: number | null;
  stdout: string;
  stderr: string;
  changed: string[];
  sent: string[];
  ran: string[];
};

export interface Session {
  call(asked: Asked): Promise<Called>;
}

export interface Context {
  test(name: string, run: (t: Context) => Promise<void>): Promise<unknown>;
  after(run: () => void): void;
  todo(message: string): void;
}

export type Cleanup = Pick<Context, 'after'>;

export interface Caller {
  readonly mocked: readonly string[];
  readonly mockedPrograms: readonly string[];
  readonly closedBy: string;
  session<Returned>(work: (session: Session) => Promise<Returned>): Promise<Returned>;
  readonly watched: string;
}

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

export type Heard = { sent: string[]; ran: string[] };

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

export const changedIn = (
  before: ReadonlyMap<string, string>,
  after: ReadonlyMap<string, string>,
) =>
  [...new Set([...before.keys(), ...after.keys()])].filter(
    rel => before.get(rel) !== after.get(rel),
  );

export const mockedBy = (samples: Samples) =>
  (samples.mocks ?? []).flatMap(made =>
    'remote' in made ? (remote.nameOf(made.remote) ?? []) : [],
  );

export const mockedPrograms = (samples: Samples) =>
  (samples.mocks ?? []).flatMap(made =>
    'program' in made ? (program.declaredOf(made.program)?.name ?? []) : [],
  );

import { $try } from '@honeyglass/utils/ts';
import {
  invalidInput,
  MOCK_ORIGINS_VARIABLE,
  MOCKS_ONLY_VARIABLE,
  nameIssue,
  NOTHING_CHANGED,
  refusedWith,
  urlNotAllowed,
} from '#core';
import type { Issue, RemoteMock } from '#core';
import { servedBy } from '#program';
import { heard, mockResponse, urlVariableOf } from '#remote';
import { seedIssues } from '#tool';
import { answerIn, Overview, resultOf } from './answer.schema.ts';
import { changedIn, mockedBy, mockedPrograms } from './caller.ts';
import type { Asked, Caller, Cleanup, Heard, Session } from './caller.ts';
import type { Samples } from './run.ts';
import { KIT_VARIABLES, NO_ROUTE } from './limits.ts';

type Program = {
  words: readonly string[];
  env: Record<string, string>;
  seed?: { readonly [root: string]: string | undefined };
};

type Placed = { root: string; variable?: string | undefined; location?: string | undefined };

export async function programCaller(
  t: Cleanup,
  words: readonly string[],
  samples: Samples,
): Promise<Caller> {
  const node = await import('#node');
  const heardOf: Heard = { sent: [], ran: [] };
  const all = samples.mocks ?? [];
  const mocks = all
    .filter(made => 'remote' in made)
    .map(made => ({ made, variable: variableOf(made) }));
  const programs = all.filter(made => 'program' in made);
  const ownRoute = servedBy(programs, run => heardOf.ran.push(run), node.network.encode);
  const own = await node.serve(
    async (method, path, body) => ownRoute(method, path, body) ?? NO_ROUTE,
  );
  t.after(own.close);
  const addresses: [string, string][] = [];
  const origins: string[] = [own.url];
  for (const { made, variable } of mocks) {
    const recorded = heard(made, route => heardOf.sent.push(route));
    const server = await node.serve(async (method, path) => mockResponse(recorded, method, path));
    t.after(server.close);
    addresses.push([variable, server.url]);
    origins.push(server.url);
  }
  const token = node.nonce();
  const served = origins.join(',');
  const kit = {
    ...Object.fromEntries(addresses),
    [MOCKS_ONLY_VARIABLE]: token,
    [MOCK_ORIGINS_VARIABLE]: served,
  };
  const env = { ...samples.env, ...kit };
  const bare: Program = { words, env };
  const roots = await rootsOf(bare, heardOf);
  const kitVariables = [...Object.keys(kit), ...roots.flatMap(({ variable }) => variable ?? [])];
  const [wrong, ...more] = [
    ...kitVariableIssues(samples.env ?? {}, kitVariables),
    ...seedIssues(
      samples.seed ?? {},
      roots.map(({ root }) => root),
    ),
    ...fixedSeedIssues(samples.seed ?? {}, roots),
  ];
  if (wrong !== undefined) throw refusedWith([wrong, ...more], NOTHING_CHANGED);
  const run = { words, env, ...(samples.seed === undefined ? {} : { seed: samples.seed }) };
  return {
    mocked: mockedBy(samples),
    mockedPrograms: mockedPrograms(samples),
    closedBy: token,
    session: work => inSession(run, roots, heardOf, work),
    watched:
      'the kit watches the scratch directory, which holds the home, temp and working directories of the program',
  };
}

function variableOf(made: RemoteMock) {
  const variable = urlVariableOf(made.remote);
  if (variable !== undefined) return variable;
  const message =
    'a mock stands for a remote with a fixed URL or a public one, so the program cannot reach it: give a server its URL with envUrl, and mock a public remote in the process of the test';
  throw refusedWith([urlNotAllowed.issue(message)], NOTHING_CHANGED);
}

function fixedSeedIssues(
  seed: { readonly [root: string]: string | undefined },
  roots: readonly Placed[],
) {
  return roots
    .filter(({ root, variable, location }) => {
      const filled = variable !== undefined || location !== undefined;
      return filled === false && Object.hasOwn(seed, root);
    })
    .map(({ root }): Issue => {
      const message = `the root ${root} lies in a directory of the tool, which the kit does not fill: seed that directory yourself`;
      return invalidInput.at(['seed', root], message);
    });
}

export function kitVariableIssues(
  env: Readonly<Record<string, string>>,
  more: readonly string[] = [],
) {
  const taken = new Set([...KIT_VARIABLES, ...more]);
  return Object.keys(env)
    .filter(variable => taken.has(variable))
    .map((variable): Issue =>
      invalidInput.at('env', `${variable} is a variable the test kit sets itself`),
    );
}

async function rootsOf(bare: Program, heardOf: Heard): Promise<Placed[]> {
  const called = await inSession(bare, [], heardOf, session => session.call({ argv: ['schema'] }));
  const overview = resultOf(answerIn(called.stdout).answer, Overview);
  return overview?.roots ?? [];
}

async function inSession<Returned>(
  run: Program,
  roots: readonly Placed[],
  heardOf: Heard,
  work: (session: Session) => Promise<Returned>,
) {
  const moved = roots.flatMap(({ root, variable }) =>
    variable === undefined ? [] : [{ root, variable }],
  );
  // The names come from the program, which may be no tool of adx, and the name of a root builds a
  // directory of the scratch.
  const [unnamed, ...more] = moved.flatMap(({ root, variable }) =>
    [nameIssue('root', root), nameIssue('variable', variable)].filter(issue => issue !== undefined),
  );
  if (unnamed !== undefined) throw refusedWith([unnamed, ...more], NOTHING_CHANGED);
  const node = await import('#node');
  const made = node.scratch(undefined);
  const placed = moved.map(({ root, variable }) => ({
    root,
    variable,
    directory: `${made.directory}/roots/${root}`,
  }));
  const env = { ...run.env, ...Object.fromEntries(placed.map(p => [p.variable, p.directory])) };
  const session: Session = {
    call: async (asked: Asked) => {
      const before = node.snapshot(made.directory);
      heardOf.sent.length = 0;
      heardOf.ran.length = 0;
      const ran = await node.program(run.words, {
        argv: asked.argv,
        cwd: made.cwd,
        home: made.home,
        tmp: made.tmp,
        env,
        stdin: asked.stdin ?? null,
      });
      return {
        ...asked,
        exitCode: ran.exit,
        stdout: ran.out,
        stderr: ran.err,
        changed: changedIn(before, node.snapshot(made.directory)),
        sent: [...heardOf.sent],
        ran: [...heardOf.ran],
      };
    },
  };
  const seedOf = (root: string) =>
    run.seed !== undefined && Object.hasOwn(run.seed, root) ? run.seed[root] : undefined;
  const { data, error } = await $try(() => {
    if (placed.length > 0) made.disk.makeDirectory(`${made.directory}/roots`, 0o700);
    for (const { root, directory } of placed) {
      const seed = seedOf(root);
      if (seed === undefined) made.disk.makeDirectory(directory, 0o700);
      else node.seeded(seed, directory);
    }
    for (const { root } of roots.filter(({ variable }) => variable === undefined)) {
      const seed = seedOf(root);
      if (seed !== undefined) node.seeded(seed, made.cwd);
    }
    return work(session);
  });
  made.remove();
  if (error !== null) throw error;
  return data;
}

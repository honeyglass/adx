/**
 * How conformance calls a tool as a real program, started from its command line.
 *
 * programCaller: the caller of a command line, such as ['node', 'bin/tracker.ts'].
 * kitVariableIssues: one issue per variable of the samples that the kit sets itself.
 *
 * Each session is a fresh scratch folder with a home, a temp folder and a working directory.
 * Each root the tool names with a variable lies in the scratch folder too, so the program never
 * reaches the person's data; a root whose name or variable has not its form is refused before a
 * folder is made (decision 90). The seed of each root is copied into its folder, that of a root
 * without a variable into the working directory, which it follows; a root without a seed starts
 * empty, and a seed of a root the tool does not have is refused before a probe (decision 104). Each fake answers on a local port, and the
 * variable of its remote's address points the program there. ADX_FAKES_ONLY, a fresh token, closes
 * the program's network to the origins ADX_FAKE_ORIGINS names, those of the fakes, so a remote
 * without a fake reaches no server, not even one on the machine itself (decision 86). The fake
 * of a program reaches the tool with no variable of its own: every origin the kit serves answers
 * the kit's own route for it, before the routes of the fake of a remote, and with fakes of
 * programs alone the kit serves one origin for them (decision 106). The roots
 * come from `tool schema`, which the caller reads once in a bare session.
 *
 * The kit sets PATH, HOME, TMPDIR, the two variables above, the variable of each root and the
 * address of each fake; a variable of the samples cannot replace them, and naming one is refused.
 *
 * @example const caller = await programCaller(t, ['node', 'bin/tracker.ts'], samples);
 */
import { $try } from '@honeyglass/utils/ts';
import {
  FAKE_ORIGINS,
  FAKES_ONLY,
  nameIssue,
  NOTHING_CHANGED,
  refusedWith,
  schemaFailed,
  urlNotAllowed,
} from '../core/index.ts';
import type { Incoming, Issue, RemoteFake } from '../core/index.ts';
import { network, nonce, program, scratch, seeded, serve, snapshot } from '../node/index.ts';
import { servedBy } from '../program/index.ts';
import { fakeAnswer, heard, urlVariableOf } from '../remote/index.ts';
import { seedIssues } from '../tool/index.ts';
import { answerIn, Overview, resultOf } from './answer.schema.ts';
import { changedIn, fakedBy, fakedPrograms } from './caller.ts';
import type { Asked, Caller, Cleanup, Heard, Session } from './caller.ts';
import type { Samples } from './run.ts';

type Program = {
  words: readonly string[];
  env: Record<string, string>;
  seed?: { readonly [root: string]: string | undefined };
};

type Placed = { root: string; variable?: string | undefined; place?: string | undefined };

/**
 * @param t - what closes the servers of the fakes when the check ends
 * @param words - the command line that starts the tool
 * @param samples - the variables, the seed and the fakes of every call
 * @throws a refusal URL_NOT_ALLOWED for a fake whose remote has a fixed address or is public,
 * SCHEMA at `env` for a variable of the samples the kit sets itself, and SCHEMA at `seed` for a
 * seed of a root the program does not have
 */
export async function programCaller(
  t: Cleanup,
  words: readonly string[],
  samples: Samples,
): Promise<Caller> {
  const heardOf: Heard = { sent: [], ran: [] };
  const all = samples.fakes ?? [];
  const fakes = all
    .filter(made => 'remote' in made)
    .map(made => ({ made, variable: variableOf(made) }));
  const programs = all.filter(made => 'program' in made);
  // The kit's own route answers on every origin, before the routes of the fake served there.
  const ownRoute = servedBy(programs, run => heardOf.ran.push(run), network.encode);
  // One server after another, each closed when the test ends, so none is left listening.
  const addresses: [string, string][] = [];
  const origins: string[] = [];
  for (const { made, variable } of fakes) {
    const recorded = heard(made, route => heardOf.sent.push(route));
    const server = await serve(
      async (method, path, body) =>
        ownRoute(method, path, body) ?? fakeAnswer(recorded, method, path),
    );
    t.after(server.close);
    addresses.push([variable, server.url]);
    origins.push(server.url);
  }
  // With fakes of programs alone, one origin serves them.
  if (programs.length > 0 && fakes.length === 0) {
    const server = await serve(
      async (method, path, body) => ownRoute(method, path, body) ?? NO_ROUTE,
    );
    t.after(server.close);
    origins.push(server.url);
  }
  const token = nonce();
  // a fake's server answers at the root of its origin, so its url is its origin
  const served = origins.join(',');
  const kit = { ...Object.fromEntries(addresses), [FAKES_ONLY]: token, [FAKE_ORIGINS]: served };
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
    faked: fakedBy(samples),
    fakedPrograms: fakedPrograms(samples),
    closedBy: token,
    session: work => inSession(run, roots, heardOf, work),
    watched:
      'the kit watches the scratch folder, which holds the home, temp and working folders of the program',
  };
}

/** What the origin of the fakes of programs answers any request that is none of the kit's own. */
const NO_ROUTE: Incoming = {
  status: 404,
  headers: { 'content-type': 'text/plain; charset=utf-8' },
  body: { text: 'this origin serves the fakes of programs only\n' },
};

// The address of the remote is the one value of its fake the program reads, from its variable.
// A public remote reads every address from a field, so it has none either. Every fake is
// checked before the first server starts.
function variableOf(made: RemoteFake) {
  const variable = urlVariableOf(made.remote);
  if (variable !== undefined) return variable;
  const message =
    'a fake stands for a remote with a fixed address or a public one, so the program cannot reach it: give a server its address with envUrl, and fake a public remote in the process of the test';
  throw refusedWith([urlNotAllowed.issue(message)], NOTHING_CHANGED);
}

/**
 * An allow-list: the kit fills the folder of a root with a variable in the scratch, and of a root
 * with a place but no variable, a marker or cwd, in the working directory. `schema` shows no
 * place for a root at a fixed path (decision 96), a real folder of the tool, which the kit never
 * writes into, and so for any root without either.
 *
 * @param seed - the folder of each root, by the name of the root
 * @param roots - the roots `schema` names, with their variable and place
 * @returns one SCHEMA issue at `seed` per seed of a root the kit does not fill
 */
function fixedSeedIssues(
  seed: { readonly [root: string]: string | undefined },
  roots: readonly Placed[],
) {
  return roots
    .filter(({ root, variable, place }) => {
      const filled = variable !== undefined || place !== undefined;
      return filled === false && Object.hasOwn(seed, root);
    })
    .map(({ root }): Issue => {
      const message = `the root ${root} lies in a folder of the tool, which the kit does not fill: seed that folder yourself`;
      return schemaFailed.at(['seed', root], message);
    });
}

/** The variables the kit always sets: a definition, from node/program.ts and this file. */
const KIT_VARIABLES = ['PATH', 'HOME', 'TMPDIR', FAKES_ONLY, FAKE_ORIGINS];

/**
 * @param env - the variables of the samples
 * @param more - the variables the kit sets for this tool, such as those of its roots
 * @returns one SCHEMA issue at `env` per variable the kit sets itself
 */
export function kitVariableIssues(
  env: Readonly<Record<string, string>>,
  more: readonly string[] = [],
) {
  const taken = new Set([...KIT_VARIABLES, ...more]);
  return Object.keys(env)
    .filter(variable => taken.has(variable))
    .map((variable): Issue =>
      schemaFailed.at('env', `${variable} is a variable the test kit sets itself`),
    );
}

// Each root, with its variable when it has one.
async function rootsOf(bare: Program, heardOf: Heard): Promise<Placed[]> {
  const called = await inSession(bare, [], heardOf, session => session.call({ argv: ['schema'] }));
  const overview = resultOf(answerIn(called.out).answer, Overview);
  return overview?.roots ?? [];
}

// A root's name and variable come from the program, which may be no tool of adx, and the name
// builds a folder of the scratch, so each keeps to its form before the scratch is made.
async function inSession<T>(
  run: Program,
  roots: readonly Placed[],
  heardOf: Heard,
  work: (session: Session) => Promise<T>,
) {
  const moved = roots.flatMap(({ root, variable }) =>
    variable === undefined ? [] : [{ root, variable }],
  );
  const [unnamed, ...more] = moved.flatMap(({ root, variable }) =>
    [nameIssue('root', root), nameIssue('variable', variable)].filter(issue => issue !== undefined),
  );
  if (unnamed !== undefined) throw refusedWith([unnamed, ...more], NOTHING_CHANGED);
  const made = scratch(undefined);
  const placed = moved.map(({ root, variable }) => ({
    root,
    variable,
    folder: `${made.folder}/roots/${root}`,
  }));
  const env = { ...run.env, ...Object.fromEntries(placed.map(p => [p.variable, p.folder])) };
  const session: Session = {
    call: async (asked: Asked) => {
      const before = snapshot(made.folder);
      heardOf.sent.length = 0;
      heardOf.ran.length = 0;
      const ran = await program(run.words, {
        argv: asked.argv,
        cwd: made.cwd,
        home: made.home,
        tmp: made.tmp,
        env,
        stdin: asked.stdin ?? null,
      });
      return {
        ...asked,
        ...ran,
        changed: changedIn(before, snapshot(made.folder)),
        sent: [...heardOf.sent],
        ran: [...heardOf.ran],
      };
    },
  };
  // The seed is copied inside the one $try, so a seed that cannot be copied removes the scratch
  // too.
  const seedOf = (root: string) =>
    run.seed !== undefined && Object.hasOwn(run.seed, root) ? run.seed[root] : undefined;
  const { data, error } = await $try(() => {
    if (placed.length > 0) made.disk.makeFolder(`${made.folder}/roots`, 0o700);
    for (const { root, folder } of placed) {
      const seed = seedOf(root);
      if (seed === undefined) made.disk.makeFolder(folder, 0o700);
      else seeded(seed, folder);
    }
    for (const { root } of roots.filter(({ variable }) => variable === undefined)) {
      const seed = seedOf(root);
      if (seed !== undefined) seeded(seed, made.cwd);
    }
    return work(session);
  });
  made.remove();
  if (error !== null) throw error;
  return data;
}

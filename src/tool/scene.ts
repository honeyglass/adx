/**
 * The surroundings of a call in the process of a test, so a test never touches the person's data.
 *
 * inScratch: runs the work in a fresh home folder with the seed of each root copied into its
 * folder, in the working directory the test names or a fresh one, with the variables and the
 * fakes the test names.
 * seedIssues: one SCHEMA issue per root of a seed that the tool does not have (decision 104).
 * Every root the test does not name lies in the scratch folder, also one at an absolute place.
 * A root without a seed starts empty.
 *
 * The scratch folders are removed on every path, also when the work fails. Node enters through
 * an import when a test runs, as main() imports it, so code that only builds a tool loads none.
 *
 * @example const ran = await inScratch(shell, { seed: { home: 'seed' } }, around => call(shell, around));
 */
import { $try } from '@honeyglass/utils/ts';
import type { Scene } from '../command/index.ts';
import { kindOfIssue, NOTHING_CHANGED, Refused, schemaFailed } from '../core/index.ts';
import type { Issue, Root, Surroundings } from '../core/index.ts';
import { followsCwd, isFixed, seedFolders } from '../files/index.ts';
import type { Shell } from './tool.ts';

/**
 * @param shell - what the call reads of the tool
 * @param scene - the variables, the seed and the working directory the test names
 * @param work - the call in these surroundings
 * @returns what the work answers; its error is thrown again once the folders are removed
 * @throws a refusal SCHEMA at `seed` for a seed of a root the tool does not have, of a root at a
 * fixed path, and of a root that follows a working directory the test names, before a folder is
 * made
 */
export async function inScratch<T>(
  shell: Shell,
  scene: Scene & { cwd?: string },
  work: (around: Surroundings) => Promise<T>,
): Promise<T> {
  const seed = scene.seed ?? {};
  const [wrong, ...more] = [
    ...seedIssues(
      seed,
      shell.roots.map(root => root.name),
    ),
    ...movedIssues(shell, seed, scene),
  ];
  if (wrong !== undefined) throw seedRefused([wrong, ...more]);
  const node = await import('../node/index.ts');
  const made = node.scratch(scene.cwd);
  const { home, cwd, disk, scope, network } = made;
  const around = {
    env: scene.env ?? {},
    home,
    cwd,
    disk,
    scope,
    network,
    fakes: scene.fakes ?? [],
    confined: made.folder,
    seeded: Object.keys(seed),
  };
  const { data, error } = await $try(async () => {
    for (const { root, folder } of seedFolders(shell, around, Object.keys(seed))) {
      const from = Object.hasOwn(seed, root.name) ? seed[root.name] : undefined;
      if (from !== undefined) node.seeded(from, folder);
    }
    return work(around);
  });
  made.remove();
  if (error !== null) throw error;
  return data;
}

/**
 * An allow-list: the names of the tool's roots. A seed under any other name would fill no folder,
 * so a file a probe needs would be missing without a word.
 *
 * @param seed - the folder of each root, by the name of the root
 * @param roots - the names of the tool's roots
 * @returns one SCHEMA issue at `seed` per name that is no root of the tool
 */
export function seedIssues(
  seed: { readonly [root: string]: string | undefined },
  roots: readonly string[],
) {
  return Object.keys(seed)
    .filter(name => roots.includes(name) === false)
    .map((name): Issue => schemaFailed.at(['seed', name], `the tool has no root ${name}`));
}

// run() throws it to the test as it is, and invoke() answers its kind, state and issues, so it
// names the seed of the test, not an answer of the tool.
function seedRefused(issues: readonly [Issue, ...Issue[]]) {
  const codes = issues.map(issue => issue.code).join(', ');
  const refusal = {
    kind: kindOfIssue(issues[0]),
    step: 'seed',
    reason: `the seed of the test was refused with ${codes}`,
    next: 'fix the seed the test passes, as the issues of this refusal say',
    state: NOTHING_CHANGED,
  };
  return new Refused(refusal, issues);
}

// A marker and cwd lie in the working directory, which the kit fills only when it made it: one
// the test names stays as the test left it. A root at a fixed path lies in a real folder of the
// tool, which the kit never writes into (decision 96). A root the call moves otherwise, by its
// variable or its option, the call refuses itself, once it knows its folders (Located.issues).
function movedIssues(
  shell: Shell,
  seed: { readonly [root: string]: string | undefined },
  scene: Scene & { cwd?: string },
) {
  return shell.roots
    .filter(root => Object.hasOwn(seed, root.name))
    .flatMap((root): Issue[] => {
      const lies = unfilled(root, scene);
      if (lies === undefined) return [];
      const message = `the root ${root.name} lies in ${lies}, which the kit does not fill: seed that folder yourself`;
      return [schemaFailed.at(['seed', root.name], message)];
    });
}

// Where a seed of the root would go that the kit does not fill, or undefined where it fills it.
function unfilled(root: Root, scene: Scene & { cwd?: string }) {
  if (isFixed(root)) return 'a folder of the tool';
  if (followsCwd(root) && scene.cwd !== undefined) return 'the working directory the test names';
  return undefined;
}

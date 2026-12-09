/**
 * The surroundings of a call in the process of a test, so a test never touches the person's data.
 *
 * inScratch: runs the work in a fresh home directory with the seed of each root copied into its
 * directory, in the working directory the test names or a fresh one, with the variables and the
 * mocks the test names, and the programs it lets really run.
 * seedIssues: one INVALID_INPUT issue per root of a seed that the tool does not have.
 * Every root the test does not name lies in the scratch directory, also one at an absolute place.
 * A root without a seed starts empty.
 *
 * The scratch directories are removed on every path, also when the work fails. Node enters through
 * an import when a test runs, as main() imports it, so code that only builds a tool loads none.
 *
 * @example const ran = await inScratch(shell, { seed: { home: 'seed' } }, around => call(shell, around));
 */
import { $try } from '@honeyglass/utils/ts';
import type { Scene } from '../command/index.ts';
import { actionOfIssue, invalidInput, NOTHING_CHANGED, Refused } from '../core/index.ts';
import type { Disk, Issue, Program, Root, Surroundings } from '../core/index.ts';
import { seedDirectories } from '../files/index.ts';
import type { Shell } from './tool.ts';

/**
 * @param shell - what the call reads of the tool
 * @param scene - the variables, the seed, the working directory and the programs the test names
 * @param work - the call in these surroundings
 * @returns what the work answers; its error is thrown again once the directories are removed
 * @throws a refusal INVALID_INPUT at `seed` for a seed of a root the tool does not have, before a
 * directory is made, and for one whose directory lies outside the scratch directory, before a seed is copied
 */
export async function inScratch<T>(
  shell: Shell,
  scene: Scene & { cwd?: string; programs?: readonly Program[] },
  work: (around: Surroundings) => Promise<T>,
): Promise<T> {
  const seed = scene.seed ?? {};
  const [wrong, ...more] = seedIssues(
    seed,
    shell.roots.map(root => root.name),
  );
  if (wrong !== undefined) throw seedRefused([wrong, ...more]);
  const node = await import('../node/index.ts');
  const made = node.scratch(scene.cwd);
  const { home, cwd, disk, scope, network, programs } = made;
  const around = {
    env: scene.env ?? {},
    home,
    cwd,
    disk,
    scope,
    network,
    programs,
    mocks: scene.mocks ?? [],
    real: scene.programs ?? [],
    confined: made.directory,
    seeded: Object.keys(seed),
  };
  const { data, error } = await $try(async () => {
    const directories = seedDirectories(shell, around, Object.keys(seed));
    const [outside, ...beside] = unfilledIssues(directories, made.directory, disk);
    if (outside !== undefined) throw seedRefused([outside, ...beside]);
    const scratch = realPlace(disk, made.directory);
    for (const { root, directory } of directories) {
      const from = Object.hasOwn(seed, root.name) ? seed[root.name] : undefined;
      if (from === undefined || directory === undefined) continue;
      // on the disk, just before the copy: a link an earlier seed brought may lead the directory out
      const lies = realPlace(disk, directory);
      if (disk.within(lies, scratch) === false) throw seedRefused([outsideIssue(root)]);
      node.seeded(from, directory);
    }
    return work(around);
  });
  made.remove();
  if (error !== null) throw error;
  return data;
}

/**
 * An allow-list: the names of the tool's roots. A seed under any other name would fill no directory,
 * so a file a probe needs would be missing without a word.
 *
 * @param seed - the directory of each root, by the name of the root
 * @param roots - the names of the tool's roots
 * @returns one INVALID_INPUT issue at `seed` per name that is no root of the tool
 */
export function seedIssues(
  seed: { readonly [root: string]: string | undefined },
  roots: readonly string[],
) {
  return Object.keys(seed)
    .filter(name => roots.includes(name) === false)
    .map((name): Issue => invalidInput.at(['seed', name], `the tool has no root ${name}`));
}

// run() throws it to the test as it is, and invoke() answers its action, state and issues, so it
// names the seed of the test, not an answer of the tool.
function seedRefused(issues: readonly [Issue, ...Issue[]]) {
  const codes = issues.map(issue => issue.code).join(', ');
  const refusal = {
    kind: actionOfIssue(issues[0]),
    step: 'seed',
    reason: `the seed of the test was refused with ${codes}`,
    next: 'fix the seed the test passes, as the issues of this refusal say',
    state: NOTHING_CHANGED,
  };
  return new Refused(refusal, issues);
}

// A property: the kit copies a seed only into a directory inside its scratch directory, its home or a
// working directory it made, so it writes into no directory of the person nor of the tool, whatever
// kind of place a root has. A working directory the test names, a root at a fixed path and one
// whose directory is not there all lie outside. This checks the form of every seed's directory before
// any copy; the real place is checked again just before each copy. A root the call moves, by its
// variable or its option, the call refuses itself, once it knows its directories (Located.issues).
function unfilledIssues(
  directories: readonly { root: Root; directory: string | undefined }[],
  scratch: string,
  disk: Disk,
) {
  return directories
    .filter(({ directory }) => directory === undefined || disk.within(directory, scratch) === false)
    .map(({ root }) => outsideIssue(root));
}

const outsideIssue = (root: Root): Issue =>
  invalidInput.at(
    ['seed', root.name],
    `the root ${root.name} lies outside the scratch directory of the kit, which fills no other directory: seed that directory yourself`,
  );

// The real place of a directory that need not be there yet: its nearest real parent and the parts
// below it, so a link on the way counts where it leads.
function realPlace(disk: Disk, path: string): string {
  const real = disk.real(path);
  if (real !== undefined) return real;
  const parent = disk.parent(path);
  return parent === path ? path : disk.join(realPlace(disk, parent), disk.relative(parent, path));
}

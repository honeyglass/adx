import { $try } from '@honeyglass/utils/ts';
import { actionOfIssue, invalidInput, NOTHING_CHANGED, Refused } from '#core';
import type { Disk, Issue, Program, Root, Samples, Surroundings } from '#core';
import { seedDirectories } from '#files';
import type { ResolvedSpec } from './tool.ts';

export async function inScratch<Returned>(
  spec: ResolvedSpec,
  samples: Samples & { cwd?: string; programs?: readonly Program[] },
  work: (around: Surroundings) => Promise<Returned>,
): Promise<Returned> {
  const seed = samples.seed ?? {};
  const [wrong, ...more] = seedIssues(
    seed,
    spec.roots.map(root => root.name),
  );
  if (wrong !== undefined) throw seedRefused([wrong, ...more]);
  const node = await import('#node');
  const made = node.scratch(samples.cwd);
  const { home, cwd, disk, scope, network, programs } = made;
  const around = {
    env: samples.env ?? {},
    home,
    cwd,
    disk,
    scope,
    network,
    programs,
    mocks: samples.mocks ?? [],
    real: samples.programs ?? [],
    confined: made.directory,
    seeded: Object.keys(seed),
  };
  const { data, error } = await $try(async () => {
    const directories = seedDirectories(spec, around, Object.keys(seed));
    const [outside, ...beside] = unfilledIssues(directories, made.directory, disk);
    if (outside !== undefined) throw seedRefused([outside, ...beside]);
    const scratch = realPlace(disk, made.directory);
    for (const { root, directory } of directories) {
      const from = Object.hasOwn(seed, root.name) ? seed[root.name] : undefined;
      if (from === undefined || directory === undefined) continue;
      // Checked again just before the copy: a link an earlier seed brought may lead it out.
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

export function seedIssues(
  seed: { readonly [root: string]: string | undefined },
  roots: readonly string[],
) {
  return Object.keys(seed)
    .filter(name => roots.includes(name) === false)
    .map((name): Issue => invalidInput.at(['seed', name], `the tool has no root ${name}`));
}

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

function realPlace(disk: Disk, path: string): string {
  const real = disk.real(path);
  if (real !== undefined) return real;
  const parent = disk.parent(path);
  return parent === path ? path : disk.join(realPlace(disk, parent), disk.relative(parent, path));
}

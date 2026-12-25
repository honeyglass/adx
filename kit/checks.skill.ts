import { $try } from '@honeyglass/utils/ts';
import { SKILL_NAME } from '#tool';
import { FRONTMATTER, FRONTMATTER_BYTES } from './limits.ts';

export type Failure = { reason: string; next: string; findings: string[] };

export async function skillFailure(
  skill: string,
  file: string | undefined,
): Promise<Failure | undefined> {
  if (SKILL_NAME.test(skill) === false) return misnamed(skill);
  if (file === undefined) return unnamed(skill);
  const read = await placedText(skill, file);
  if (read.error !== null) {
    return fileFailure(file, [`samples.skillFile ${file} cannot be read: ${String(read.error)}`]);
  }
  if (read.data === undefined) return fileFailure(file, [`samples.skillFile ${file} is no file`]);
  const head = FRONTMATTER.exec(read.data)?.[0] ?? '';
  const named = /^name:[ \t]*\S/m.test(head) && /^description:[ \t]*\S/m.test(head);
  if (named) return undefined;
  return fileFailure(file, [
    `the SKILL.md of ${skill} starts with no frontmatter with name and description`,
  ]);
}

async function placedText(skill: string, file: string) {
  const node = await import('#node');
  const made = node.scratch(undefined);
  const read = await $try(() =>
    node.placeSkill(file, made.home, skill)
      ? (node.textAt(node.skillAt(made.home, skill), FRONTMATTER_BYTES) ?? '')
      : undefined,
  );
  made.remove();
  return read;
}

const fileFailure = (file: string, findings: string[]): Failure => ({
  reason: `the SKILL.md at ${file} is no skill the kit can read`,
  next: 'name in samples.skillFile a SKILL.md that starts with a frontmatter with name and description',
  findings,
});

const misnamed = (skill: string): Failure => ({
  reason: `the skill name ${JSON.stringify(skill)} cannot name a directory under ~/.claude/skills/`,
  next: 'rename the skill in tool(): lowercase letters, digits and -, at most 64 characters',
  findings: [`the skill ${JSON.stringify(skill)} has no name of lowercase letters, digits and -`],
});

const unnamed = (skill: string): Failure => ({
  reason: `the tool names the skill ${skill}, and the samples name no SKILL.md`,
  next: "name the repository's SKILL.md in samples.skillFile, relative to the test's working directory",
  findings: [`the tool names the skill ${skill}, and samples.skillFile names no SKILL.md`],
});

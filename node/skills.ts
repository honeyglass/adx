import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

export const skillAt = (home: string, name: string) =>
  join(home, '.claude', 'skills', name, 'SKILL.md');

export function placeSkill(file: string, home: string, name: string) {
  const source = resolve(file);
  if (existsSync(source) === false || statSync(source).isFile() === false) return false;
  const target = skillAt(home, name);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(source, target);
  return true;
}

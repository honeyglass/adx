import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
export const skillAt = (home, name) => join(home, '.claude', 'skills', name, 'SKILL.md');
export function placeSkill(file, home, name) {
    const source = resolve(file);
    if (existsSync(source) === false || statSync(source).isFile() === false)
        return false;
    const target = skillAt(home, name);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(source, target);
    return true;
}

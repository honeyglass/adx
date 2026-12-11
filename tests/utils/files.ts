/**
 * The one walk of the tests through the repository's files.
 *
 * filesOf: every file below a directory, by its path from the root, past dist/ at the root and
 * every node_modules/ and .git/; a link is never entered and counts as a file by its own name.
 *
 * @example const tests = filesOf(ROOT, 'proto').filter(path => path.endsWith('.test.ts'));
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * @param root - the directory the paths start from
 * @param directory - the directory below the root to walk, '' for the root itself
 * @returns each file below it, by its path from the root, with /
 */
export function filesOf(root: string, directory: string): string[] {
  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap(entry => {
    const path = directory === '' ? entry.name : `${directory}/${entry.name}`;
    if (entry.isDirectory() === false) return [path];
    return skipped(path, entry.name) ? [] : filesOf(root, path);
  });
}

// dist/ at the root is the build, node_modules/ anywhere the installed packages, .git/ git's own.
const skipped = (path: string, name: string) =>
  path === 'dist' || name === 'node_modules' || name === '.git';

/**
 * What a directory holds, so the test kit sees whether a call changed anything in its scratch directory.
 *
 * snapshot: every entry below a directory, by its path, with what tells it apart from another.
 * testDirectory: the entries at the top of the working directory of the test's process but `.git`,
 * each by its kind, size and time of change, which costs one read of the directory.
 *
 * A file stands as its mode and the digest of its bytes, a link as its target, and a directory as
 * its mode, so a write, a new mode, a new link and a new directory all show. A link is never followed.
 *
 * @example const before = snapshot(directory);
 */
import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync, readlinkSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

/** @returns each entry below the directory, by its path relative to it */
export function snapshot(directory: string): Map<string, string> {
  const entries = readdirSync(directory, { recursive: true, encoding: 'utf8' }).sort();
  return new Map(entries.map(rel => [rel, entryOf(join(directory, rel))]));
}

function entryOf(path: string) {
  const stats = lstatSync(path);
  const mode = (stats.mode & 0o777).toString(8);
  if (stats.isSymbolicLink()) return `link to ${readlinkSync(path)}`;
  if (stats.isDirectory()) return `directory ${mode}`;
  return `file ${mode} ${createHash('sha256').update(readFileSync(path)).digest('hex')}`;
}

/** @returns each entry at the top of the working directory of the process, but `.git` */
export function testDirectory(): Map<string, string> {
  const directory = process.cwd();
  const names = readdirSync(directory)
    // A definition, from git's gitrepository-layout(5): `.git` at the top of a working tree is
    // git's own directory, or the file that points at it. A `git status`, such as an editor runs
    // while a test runs, can rewrite the index and so changes the time of `.git`.
    .filter(name => name !== '.git')
    .sort();
  return new Map(
    names.map(name => {
      const stats = lstatSync(join(directory, name));
      return [name, `${stats.isDirectory() ? 'directory' : 'file'} ${stats.size} ${stats.mtimeMs}`];
    }),
  );
}

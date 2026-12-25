import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync, readlinkSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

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

export function testDirectory(): Map<string, string> {
  const directory = process.cwd();
  const names = readdirSync(directory)
    // A definition, from gitrepository-layout(5): git's own, which a `git status` can change.
    .filter(name => name !== '.git')
    .sort();
  return new Map(
    names.map(name => {
      const stats = lstatSync(join(directory, name));
      return [name, `${stats.isDirectory() ? 'directory' : 'file'} ${stats.size} ${stats.mtimeMs}`];
    }),
  );
}

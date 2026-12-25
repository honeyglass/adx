import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readSync, statSync, writeFileSync } from 'node:fs';

export function textAt(path: string, limit: number) {
  if (existsSync(path) === false || statSync(path).isFile() === false) return undefined;
  const fd = openSync(path, 'r');
  const bytes = new Uint8Array(limit);
  const read = readSync(fd, bytes, 0, limit, 0);
  closeSync(fd);
  return new TextDecoder().decode(bytes.subarray(0, read));
}

export const keep = (path: string, text: string) => writeFileSync(path, text);

export const digestOf = (text: string) => createHash('sha256').update(text).digest('hex');

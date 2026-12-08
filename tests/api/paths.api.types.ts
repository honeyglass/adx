/**
 * What must and must not compile with the built inFile, with and without a remote.
 *
 * The typecheck reads this file, and nothing runs it.
 *
 * @example pnpm run typecheck
 */
import type { z } from 'zod';
import { envDir, inFile, remote, root } from '@honeyglass/adx';
import type { File, RemoteFile } from '@honeyglass/adx';

const home = root('home', envDir('TYPES_HOME'), { description: 'holds the notes' });
const web = remote('web', { label: 'the web', public: true });
const api = remote('api', { label: 'the api', url: 'https://api.example.com' });

// Without a remote, the field is a File, as it was: each type takes the other.
const plain = inFile(home, { label: 'note' });
export const toFile = (value: z.output<typeof plain>): File => value;
export const fromFile = (value: File): z.output<typeof plain> => value;

// With a remote, the field is a File or a RemoteFile, and only a File says whether it exists.
const either = inFile(home, { label: 'note', remote: web });
export const toEither = (value: z.output<typeof either>): File | RemoteFile => value;
export const fromRemote = (value: RemoteFile): z.output<typeof either> => value;
export const read = (value: z.output<typeof either>) => value.text(4096);
// @ts-expect-error a RemoteFile has no exists
export const exists = (value: z.output<typeof either>) => value.exists;
export const narrowed = (value: z.output<typeof either>) => 'path' in value && value.exists;

// @ts-expect-error only a public remote reads an address a field names
inFile(home, { label: 'note', remote: api });

// The options in a variable, which a literal no longer checks for unknown keys, pick the same form.
const withWeb = { label: 'note', remote: web };
const viaVariable = inFile(home, withWeb);
export const fromRemoteVariable = (value: RemoteFile): z.output<typeof viaVariable> => value;
const plainOptions = { label: 'note' };
const plainVariable = inFile(home, plainOptions);
export const toFileVariable = (value: z.output<typeof plainVariable>): File => value;
const withApi = { label: 'note', remote: api };
// @ts-expect-error a server remote in a variable compiles neither
inFile(home, withApi);

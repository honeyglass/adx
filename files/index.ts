/**
 * Roots and files: the directories a tool may use, the paths a call names, and the writes of a plan.
 *
 * envDir, marker, cwd, root, rootOptions, descriptionOf, shownLocation: where a root lies, the root, each
 * root by its name, with the variable that moves it, what a root holds, and its default location.
 * followsCwd, isReadOnly, readOnlyIssue, fixedIssue, markerIssue, locationIssue: a root that lies
 * where the working directory is, one that only reads, and the DECLARATION of one declared wrong.
 * dir, inFile, outFile, id, multiline, Roots: the field schemas adx gives, and a field's roots.
 * isUnnamed, writtenRoot, rootsOf, remoteOf: a path field without its label, the root an outFile
 * writes into, the roots of any path field, and the remote of an inFile that takes an address.
 * Located, Moved, within, seedDirectories: the roots of one call, the call a handler reads in, and
 * the directories the test kit seeds.
 * staging, Replace: the writes of one call, which the tool hands its command.
 * CHANGES_LIMIT, CHANGES_BYTES, NAME_BYTES: the limits of the changes and of a name in a path.
 * pathOutside, notAFile, notADirectory, alreadyExists, pathRefused, rootNotFound: the codes files/
 * raises, which `schema` lists.
 *
 * @example import { root, envDir, staging } from '#files';
 */
export { Located, seedDirectories, within } from './located.ts';
export type { Moved } from './located.ts';
export {
  cwd,
  descriptionOf,
  envDir,
  fixedIssue,
  followsCwd,
  isReadOnly,
  locationIssue,
  marker,
  markerIssue,
  readOnlyIssue,
  root,
  rootOptions,
  shownLocation,
} from './roots.ts';
export { CHANGES_BYTES, CHANGES_LIMIT, NAME_BYTES } from './limits.ts';
export {
  alreadyExists,
  notADirectory,
  notAFile,
  pathOutside,
  pathRefused,
  rootNotFound,
} from './issues.ts';
export {
  dir,
  id,
  inFile,
  isUnnamed,
  multiline,
  outFile,
  remoteOf,
  rootsOf,
  writtenRoot,
} from './fields.schema.ts';
export type { Roots } from './fields.schema.ts';
export { staging } from './staging.ts';
export type { Replace } from './staging.ts';

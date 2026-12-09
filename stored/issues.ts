/**
 * The codes stored/ alone raises, with their actions and hints.
 *
 * newerVersion: a stored file of a newer version than the tool reads.
 *
 * @example throw unreadable(name, of => newerVersion.issue(newer(of, version, this.version)));
 */
import { code } from '#core';

export const newerVersion = code(
  'NEWER_VERSION',
  'ask',
  'Ask the person to update the tool, which reads an older version of the data',
);

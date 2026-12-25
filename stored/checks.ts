import { declaration, keysOf } from '#core';
import type { Stored } from '#core';
import { formatsOf, isVersion } from './stored.ts';

export function kindIssues(kind: Stored<unknown, never>) {
  const formats = formatsOf(kind);
  const versions = formats.map(format => format.version);
  const downward = versions.every((version, i) => fitsAfter(version, versions[i - 1]));
  const numbers = versions.join(', ');
  return [
    ...(downward
      ? []
      : [
          `the stored kind ${kind.name} has the versions ${numbers}: each is a whole number from 1, and each .migrate lies below the one before`,
        ]),
    ...formats
      .filter(format => keysOf(format.schema).includes('version'))
      .map(
        format =>
          `version ${format.version} of the stored kind ${kind.name} has a field version, the key adx writes the version under`,
      ),
  ].map(message => declaration.issue(message));
}

const fitsAfter = (version: number, before: number | undefined) =>
  isVersion(version) && (before === undefined || version < before);

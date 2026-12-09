/**
 * The codes remote/ alone raises, with their actions and hints.
 *
 * envMissing: an environment variable the tool reads, such as its token, that is not set.
 *
 * @example throw refused(envMissing.issue(`${variable} is not set`));
 */
import { code } from '#core';

export const envMissing = code(
  'ENV_MISSING',
  'ask',
  'Ask the person to set the environment variable the message names',
);

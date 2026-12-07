// The commands of this directory, by the word that calls each.
import { add } from './add.ts';
import { domains } from './list.ts';

export const commands = { list: domains, add };

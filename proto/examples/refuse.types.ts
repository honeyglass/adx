// Guide, "Refusing bad input with a hint": an issue is raised with a message of its own.
import { code } from '@honeyglass/adx';

const blankName = code('BLANK_NAME', 'fix', 'Pass a name with a letter in it');
blankName.at('name', 'The name holds no letter');
// @ts-expect-error an issue needs a message of its own
blankName.issue();
// @ts-expect-error an issue at a field needs a message too
blankName.at('name');
// @ts-expect-error and so does an issue below a field
blankName.at(['people', 1, 'name']);

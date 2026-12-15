// A tool whose files make one code twice in two ways, one code under a name of adx and two codes
// of no code's form, as a program, since the codes of a process are one registry.
import { z } from 'zod';
import { code, read, tool } from '@honeyglass/adx';

code('TWICE', 'fix', 'Do one thing');
code('TWICE', 'ask', 'Do another thing');
code('INVALID_INPUT', 'fix', 'The name of one of adx');
code('NO;CODE', 'fix', 'A sign no code holds');
code('lower_case', 'fix', 'Letters no code holds');

const show = read({ description: 'shows', output: z.object({}), run: () => ({}) });

await tool({ name: 'codes', version: '0.1.0', description: 'x', commands: { show } }).main();

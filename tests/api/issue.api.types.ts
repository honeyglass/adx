/**
 * What must and must not compile with issue.at: it takes the places the code's .at() takes, a
 * field, a path or a root, and no message, and a handler's refuse checks its field as it checks
 * the field of the code's .at().
 *
 * The typecheck reads this file, and nothing runs it.
 *
 * @example pnpm run typecheck
 */
import { z } from 'zod';
import { code, envDir, read, root } from '@honeyglass/adx';

const unknownBlock = code('UNKNOWN_BLOCK', 'fix', 'Pass a block id the profile has');
const home = root('home', envDir('BLOCKS_HOME'), { description: 'holds the files of the test' });
const found = unknownBlock.at(['blocks', 'nobody'], 'the profile has no block nobody');

// @ts-expect-error issue.at takes no message: the issue has one
found.at('profile', 'the profile has no block nobody');

read({
  description: 'shows a profile',
  input: z.object({ profile: z.string(), place: z.enum(['field', 'path', 'root', 'typo']) }),
  example: { profile: 'acme', place: 'field' },
  output: z.object({}),
  run: ({ place }, { refuse }) => {
    if (place === 'field') return refuse(found.at('profile'));
    if (place === 'path') return refuse(found.at(['profile', 'blocks', 'nobody']));
    if (place === 'root') return refuse(found.at(home));
    // @ts-expect-error refusal at a field that does not exist, reported on this line
    if (place === 'typo') return refuse(found.at('profil'));
    // @ts-expect-error refusal below a field that does not exist, reported on this line
    return refuse(found.at(['profil', 'blocks', 'nobody']));
  },
});

// What must not compile in datadirectory.ts. The typecheck reads this file, and nothing runs it.
import { effect, Written } from '@honeyglass/adx';
import { Friend, friendFile } from './datadirectory.ts';

// ---- what must NOT compile ----
effect({
  description: 'x',
  input: Friend,
  example: { name: 'ada', lang: 'de' },
  output: Written,
  replace: 'always',
  // @ts-expect-error a write has no replaces option: the command says it, for all of its writes
  plan: (friend, { files }) => files.write(friendFile(friend.name), 'x', { replaces: 'always' }),
});
effect({
  description: 'x',
  input: Friend,
  example: { name: 'ada', lang: 'de' },
  output: Written,
  // @ts-expect-error replace takes false or 'always', and no other word
  replace: 'never',
  plan: (friend, { files }) => files.write(friendFile(friend.name), 'x'),
});

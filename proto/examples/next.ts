// Guide, "Next steps": a success, a refusal and the tool itself name the command that follows.
import { z } from 'zod';
import { code, effect, envDir, existing, id, read, root, tool } from '@honeyglass/adx';

const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });

const LANGUAGES = {
  de: { code: 'de', name: 'German', hello: 'Hallo', formal: 'Guten Tag' },
  eo: { code: 'eo', name: 'Esperanto', hello: 'Saluton', formal: undefined },
} as const;
const Lang = z.enum(['de', 'eo']);

const friendFile = (name: string) =>
  home.file(`friends/${name}.json`, { at: 'name', label: 'friend' });

const friendNames = async () =>
  (await home.list('friends', '.json', { at: home, label: 'friend' })).map(f => f.stem);

const noFormal = code(
  'NO_FORMAL_GREETING',
  'fix',
  'Greet casually, or pick a language with a formal greeting',
);

const greet = read({
  description: 'greets one person',
  input: z.object({
    name: z.string().describe('who to greet'),
    lang: Lang.default('de').describe('the language code'),
    style: z.enum(['casual', 'formal']).default('casual').describe('how to greet'),
  }),
  example: { name: 'Ada' },
  run: ({ name, lang, style }, { refuse }) => {
    const l = LANGUAGES[lang];
    if (style === 'formal' && l.formal === undefined)
      return refuse(
        noFormal
          .at('style', `${l.name} has no formal greeting`)
          .command(language.step({ lang: l.code })),
      );
    return { greeting: `${style === 'formal' ? l.formal : l.hello}, ${name}!` };
  },
});

const language = read({
  description: 'shows one language in full',
  input: z.object({ lang: Lang.describe('the language code') }),
  example: { lang: 'de' },
  run: ({ lang }) => LANGUAGES[lang],
});

const add = effect({
  description: 'remembers a friend',
  input: z.object({
    name: id().describe("the friend's short name"),
    lang: Lang.describe("the friend's language code"),
  }),
  example: { name: 'ada', lang: 'de' },
  values: { name: existing(friendNames) },
  plan: (friend, { files }) => files.write(friendFile(friend.name), JSON.stringify(friend)),
  next: (_, friend) => [greet.step({ lang: friend.lang })],
});

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  roots: [home],
  commands: { greet, language, friends: { add } },
  start: async () => {
    const friends = await friendNames();
    return friends.length === 0 ? [add.step()] : [greet.step()];
  },
});

if (import.meta.main) await hello.main();

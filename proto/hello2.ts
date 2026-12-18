// Guide, chapter "Basics": the whole hello. What must not compile stands in hello2.types.ts.
import { z } from 'zod';
import {
  code,
  detailOf,
  effect,
  envDir,
  existing,
  id,
  list,
  paged,
  read,
  root,
  tool,
  Written,
} from '@honeyglass/adx';
import { RefusalError } from '@honeyglass/utils/ts';

const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });

const LANGUAGES = [
  { code: 'ar', name: 'Arabic', hello: 'Marhaba', formal: 'As-salamu alaykum' },
  { code: 'de', name: 'German', hello: 'Hallo', formal: 'Guten Tag' },
  { code: 'en', name: 'English', hello: 'Hello', formal: 'Good day' },
  { code: 'eo', name: 'Esperanto', hello: 'Saluton' },
  // ...and 38 more
];
const byCode = (lang: string) => LANGUAGES.find(l => l.code === lang);

const languageValues = () => LANGUAGES.map(l => ({ value: l.code, description: l.name }));

const friendFile = (name: string) =>
  home.file(`friends/${name}.json`, { at: 'name', label: 'friend' });

const friendNames = async () =>
  (await home.list('friends', '.json', { at: home, label: 'friend' })).map(f => f.stem);

const noFormal = code(
  'NO_FORMAL_GREETING',
  'fix',
  'Greet casually, or pick a language with a formal greeting',
);
const blankName = code('BLANK_NAME', 'fix', 'Pass a name with a letter in it');
const noLanguage = code('LANGUAGE_NOT_FOUND', 'fix', 'Use a key the list command answers');

const greet = read({
  description: 'greets one person',
  input: z.object({
    name: z.string().describe('who to greet'),
    lang: z.string().default('en').describe('the language code'),
    style: z.enum(['casual', 'formal']).default('casual').describe('how to greet'),
  }),
  example: { name: 'Ada' },
  values: { lang: languageValues },
  output: z.object({ greeting: z.string() }),
  run: ({ name, lang, style }, { refuse }) => {
    if (name.trim() === '') return refuse(blankName.at('name', 'The name holds no letter'));
    const l = byCode(lang);
    if (l === undefined)
      throw new RefusalError({
        kind: 'bug',
        step: 'greet',
        reason: `no language ${lang}, though adx checked it against its list`,
        next: 'report the bug to the maintainer of hello',
        state: 'Nothing was greeted.',
      });
    if (style === 'formal' && l.formal === undefined)
      return refuse(
        noFormal
          .at('style', `${l.name} has no formal greeting`)
          .next(language.step({ lang: l.code })),
      );
    const word = style === 'formal' ? l.formal : l.hello;
    return { greeting: `${word}, ${name}!` };
  },
  text: result => result.greeting,
});

const Language = z.object({
  code: id().describe('the language code, such as de'),
  name: z.string().describe('the language in English'),
  hello: z.string().describe('the casual greeting'),
  formal: z.string().optional().describe('the formal greeting'),
});

const languages = list({
  description: 'lists the languages hello speaks',
  item: Language,
  key: 'code',
  fields: ['name'],
  pageSize: 10,
  run: (_, { page }) => paged(LANGUAGES, page),
});

const language = read({
  description: 'shows one language in full',
  input: z.object({ lang: id().describe('the language code') }),
  example: { lang: 'de' },
  values: { lang: detailOf(languages) },
  output: Language,
  run: ({ lang }, { refuse }) =>
    byCode(lang) ?? refuse(noLanguage.at('lang', `hello speaks no language ${lang}`)),
});

const add = effect({
  description: 'remembers a friend',
  input: z.object({
    name: id().describe("the friend's short name"),
    lang: z.string().describe("the friend's language code"),
  }),
  example: { name: 'ada', lang: 'de' },
  values: { name: existing(friendNames), lang: languageValues },
  plan: {
    output: Written,
    run: (friend, { files }) => files.write(friendFile(friend.name), JSON.stringify(friend)),
  },
  next: (_, friend) => [greet.step({ lang: friend.lang })],
});

// A command without input can refuse: an issue that concerns no field.
const noFriends = code('NO_FRIENDS', 'fix', 'Add a friend first');
const count = read({
  description: 'counts the friends',
  output: z.object({ friends: z.number() }),
  run: async (_, { refuse }) => {
    const names = await friendNames();
    return names.length === 0
      ? refuse(noFriends.issue('No friend is stored yet').next(add.step()))
      : { friends: names.length };
  },
});

// The tool: every command stands in the table, under the word that calls it.
export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  skill: 'hello',
  roots: [home],
  commands: {
    greet,
    languages,
    language,
    friends: { add, count },
  },
  start: async () => {
    const friends = await friendNames();
    return friends.length === 0 ? [add.step()] : [greet.step()];
  },
});

// An optional field the step still needs.
greet.step({ lang: 'de' }).requires('style');

export { add, language };
// for hello2.types.ts
export { blankName, friendFile, greet, Language, LANGUAGES, languages, languageValues };
export { noFormal, noFriends };
if (import.meta.main) await hello.main();

// Guide, "Options and their values" and "Refusing bad input with a hint": greet before it has steps.
import { z } from '@honeyglass/adx/zod';
import { code, read, tool } from '@honeyglass/adx';
import { RefusalError } from '@honeyglass/adx/utils';

const LANGUAGES = [
  { code: 'ar', name: 'Arabic', hello: 'Marhaba', formal: 'As-salamu alaykum' },
  { code: 'de', name: 'German', hello: 'Hallo', formal: 'Guten Tag' },
  { code: 'en', name: 'English', hello: 'Hello', formal: 'Good day' },
  { code: 'eo', name: 'Esperanto', hello: 'Saluton' },
  // ...and 38 more
];
const byCode = (lang: string) => LANGUAGES.find(l => l.code === lang);

const languageValues = () => LANGUAGES.map(l => ({ value: l.code, description: l.name }));

const noFormal = code(
  'NO_FORMAL_GREETING',
  'fix',
  'Greet casually, or pick a language with a formal greeting',
);
const blankName = code('BLANK_NAME', 'fix', 'Pass a name with a letter in it');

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
      return refuse(noFormal.at('style', `${l.name} has no formal greeting`));
    const word = style === 'formal' ? l.formal : l.hello;
    return { greeting: `${word}, ${name}!` };
  },
  text: result => result.greeting,
});

const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: { greet },
});

export { greet };
if (import.meta.main) await hello.main();

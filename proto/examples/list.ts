// Guide, "A command that returns a long list": the languages in an outline, and one in full.
import { z } from 'zod';
import { code, detailOf, id, list, paged, read, tool } from '@honeyglass/adx';

const LANGUAGES = [
  { code: 'ar', name: 'Arabic', hello: 'Marhaba', formal: 'As-salamu alaykum' },
  { code: 'de', name: 'German', hello: 'Hallo', formal: 'Guten Tag' },
  { code: 'en', name: 'English', hello: 'Hello', formal: 'Good day' },
  { code: 'eo', name: 'Esperanto', hello: 'Saluton' },
  { code: 'es', name: 'Spanish', hello: 'Hola', formal: 'Buenos días' },
  { code: 'fr', name: 'French', hello: 'Salut', formal: 'Bonjour' },
  { code: 'hi', name: 'Hindi', hello: 'Namaste' },
  { code: 'it', name: 'Italian', hello: 'Ciao', formal: 'Buongiorno' },
  { code: 'ja', name: 'Japanese', hello: 'Konnichiwa' },
  { code: 'nl', name: 'Dutch', hello: 'Hoi', formal: 'Goedendag' },
  { code: 'pt', name: 'Portuguese', hello: 'Olá', formal: 'Bom dia' },
];
const byCode = (lang: string) => LANGUAGES.find(l => l.code === lang);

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

const noLanguage = code('LANGUAGE_NOT_FOUND', 'fix', 'Use a key the list command answers');

const language = read({
  description: 'shows one language in full',
  input: z.object({ lang: id().describe('the language code') }),
  example: { lang: 'de' },
  values: { lang: detailOf(languages) },
  run: ({ lang }, { refuse }) => byCode(lang) ?? refuse(noLanguage.at('lang')),
});

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: { languages, language },
});

if (import.meta.main) await hello.main();

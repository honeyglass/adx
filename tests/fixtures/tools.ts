import { statSync, utimesSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { RefusalError } from '@honeyglass/utils/ts';
import { z } from 'zod';
import { join } from 'node:path';
import {
  cwd,
  effect,
  failed,
  inFile,
  outFile,
  keyOf,
  step,
  code,
  envDir,
  envUrl,
  existing,
  id,
  list,
  paged,
  read,
  remote,
  root,
  tool,
  Written,
} from '@honeyglass/adx';

const home = root('home', envDir('HELLO_HOME'), { description: 'holds the files of the test' });

export const api = remote('hello', {
  label: 'the hello server',
  url: envUrl('HELLO_URL', 'https://hello.example.com'),
});

export const routes = { 'GET /user': { login: 'ada' } };

const names = async () =>
  (await home.list('friends', '.json', { at: home, label: 'friend' })).map(file => file.stem);

const greet = read({
  description: 'greets one person',
  input: z.object({
    name: z.string().describe('who to greet'),
    lang: z.enum(['en', 'de']).default('en').describe('the language'),
  }),
  example: { name: 'Ada' },
  output: z.object({ greeting: z.string() }),
  run: ({ name, lang }) => ({ greeting: `${lang === 'de' ? 'Hallo' : 'Hello'}, ${name}!` }),
});

const add = effect({
  description: 'remembers a friend',
  input: z.object({ name: id().describe('a short name'), lang: z.string() }),
  example: { name: 'bob', lang: 'de' },
  values: { name: existing(names) },
  plan: {
    output: Written,
    run: ({ name, lang }, { files }) =>
      files.write(home.file(`friends/${name}.json`, { at: 'name', label: 'friend' }), lang),
  },
  next: (_, { name }) => [greet.step({ name: `${name} O'Hara` })],
});

const friends = list({
  description: 'lists the friends',
  item: z.object({ name: z.string() }),
  key: 'name',
  fields: ['name'],
  run: async (_, { page }) =>
    paged(
      (await names()).map(name => ({ name })),
      page,
    ),
});

const User = z.object({ login: z.string() });

const whoami = read({
  description: 'names the account',
  output: User,
  run: () => api.get(['user'], User),
});

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  roots: [home],
  remotes: [api],
  commands: { greet, whoami, friends: { add, list: friends } },
});

const small = <OutputSchema extends z.ZodType>(
  name: string,
  output: OutputSchema,
  run: () => z.input<OutputSchema>,
  more: object = {},
) =>
  tool({
    name: 'hello',
    version: '0.1.0',
    description: 'x',
    commands: { [name]: read({ description: 'answers', output, run, ...more }) },
  });

export const skilled = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  skill: 'hello',
  commands: { greet: read({ description: 'answers', output: z.object({}), run: () => ({}) }) },
});

export const noisy = small('chatty', z.object({ done: z.boolean() }), () => {
  console.log('debug');
  return { done: true };
});

export const unwritten = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  commands: {
    touch: effect({
      description: 'touches nothing',
      example: {},
      plan: {
        output: z.object({ done: z.boolean() }),
        run: () => ({ done: true }),
      },
    }),
  },
});

export const broken = small('crash', z.object({}), () => {
  throw new TypeError('boom');
});

export const leaky = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  commands: {
    save: effect({
      description: 'saves a note',
      example: {},
      replace: false,
      plan: {
        output: z.object({ saved: z.boolean() }),
        run: () => {
          writeFileSync('leak.txt', 'x');
          return { saved: true };
        },
      },
    }),
  },
});

export const polling = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  commands: {
    save: effect({
      description: 'saves a note',
      example: {},
      replace: false,
      plan: {
        output: z.object({ saved: z.boolean() }),
        run: () => {
          const at = statSync('.git').mtimeMs / 1000 + 1;
          utimesSync('.git', at, at);
          return { saved: true };
        },
      },
    }),
  },
});

export const sending = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  commands: {
    post: effect({
      description: 'posts a note',
      example: {},
      replace: false,
      plan: {
        output: z.object({ posted: z.boolean() }),
        run: async () => {
          await fetch(`${process.env.HELLO_URL ?? ''}/notes`, { method: 'POST' });
          return { posted: true };
        },
      },
    }),
  },
});

export const loose = small('keep', z.object({}), () => ({}), {
  input: z.looseObject({ name: z.string() }),
  example: { name: 'Ada' },
});

const shelf = (name: string) => [{ value: `${name}-1` }];

export const listless = small('pick', z.object({}), () => ({}), {
  input: z.object({ shelf: z.string(), book: z.string() }),
  example: { shelf: 'a', book: 'a-1' },
  values: {
    book: ({ shelf: name }: { shelf?: string }) => {
      if (name !== undefined) return shelf(name);
      const cause = new RefusalError({
        kind: 'ask',
        step: 'books',
        reason: 'no shelf',
        next: 'ask',
      });
      throw failed('Nothing was listed.', cause);
    },
  },
});

const languages = list({
  description: 'lists the languages',
  item: z.object({ code: z.string() }),
  key: 'code',
  fields: ['code'],
  run: (_, { page }) => paged([{ code: 'en' }], page),
});
const unknownLanguage = code('UNKNOWN_LANGUAGE', 'fix', 'Use a language the list answers');

export const commandless = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  commands: {
    languages,
    greet: read({
      description: 'greets in a language',
      input: z.object({ lang: z.string() }),
      example: { lang: 'en' },
      values: { lang: keyOf(languages) },
      output: z.object({ greeting: z.string() }),
      run: ({ lang }, { refuse }) =>
        lang === 'en'
          ? { greeting: 'Hello' }
          : refuse(
              unknownLanguage
                .at('lang', `hello speaks no language ${lang}`)
                .next(step('ask a person for the language')),
            ),
    }),
  },
});

export const templated = small('echo', z.object({}), () => ({}), {
  input: z.object({ word: z.templateLiteral([z.string()]) }),
  example: { word: 'hi' },
});

export const unstarted = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  commands: { greet: read({ description: 'greets', output: z.object({}), run: () => ({}) }) },
  start: () => {
    const cause = new RefusalError({ kind: 'ask', step: 'start', reason: 'down', next: 'ask' });
    throw failed('Nothing was started.', cause);
  },
});

export const unprintable = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  schemas: { amount: z.object({ cents: z.number() }).meta({ example: { cents: 1n } }) },
  commands: { greet: read({ description: 'greets', output: z.object({}), run: () => ({}) }) },
});

export const unexampled = small('greet', z.object({}), () => ({}), {
  input: z.object({ name: z.string() }),
});

export const misgiven = (() => {
  const pick = read({
    description: 'picks a name',
    input: z.object({ name: z.string().regex(/^a/), other: z.string() }),
    example: { name: 'a', other: 'o' },
    output: z.object({}),
    run: () => ({}),
  });
  const point = read({
    description: 'points',
    output: z.object({}),
    run: () => ({}),
    next: () => [pick.step({ name: 'x' })],
  });
  return tool({ name: 'hello', version: '0.1.0', description: 'x', commands: { pick, point } });
})();

export const fixed = remote('fixed', {
  label: 'the fixed server',
  url: 'https://fixed.example.com',
});

const here = root('here', cwd, { description: 'holds the files from here', readOnly: true });
const named = root('files', envDir('TAKING_FILES', '~'), {
  description: 'holds the files the person names',
  readOnly: true,
});
const notes = root('notes', envDir('TAKING_HOME', '~/notes'), { description: 'holds the notes' });
export const taking = tool({
  name: 'taking',
  version: '0.1.0',
  description: 'keeps notes',
  roots: [notes, here, named],
  commands: {
    take: effect({
      description: 'stores a file the person names as a note',
      input: z.object({
        from: inFile([here, named], { label: 'file' }),
        file: outFile(notes, { label: 'note' }),
      }),
      example: { from: 'Downloads/q3.md', file: 'ideas/q3.md' },
      plan: {
        output: Written,
        run: async ({ from, file }, { files }) => files.write(file, await from.text(1000)),
      },
    }),
  },
});

const fixedShelf = root('shipped', join(import.meta.dirname, 'seed'), {
  description: 'holds the friends the tool ships',
  readOnly: true,
});
export const shipped = tool({
  name: 'shipped',
  version: '0.1.0',
  description: 'shows friends',
  roots: [fixedShelf],
  commands: {
    show: read({
      description: 'shows a friend the person names',
      input: z.object({ file: inFile(fixedShelf, { label: 'friend' }) }),
      example: { file: 'friends/ada.json' },
      output: z.object({ text: z.string() }),
      run: async ({ file }) => ({ text: await file.text(1000) }),
    }),
  },
});

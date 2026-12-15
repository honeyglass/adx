/**
 * Tools for the api test of conformance: one that keeps every probed rule, and one per broken
 * rule, each broken in one place.
 *
 * hello, api, routes: the tool that keeps the rules, its remote, and the routes of its mock.
 * quoting: a tool that keeps the rules and names commands in every quoting of sh.
 * noisy, unlisted, unbounded, unwritten, broken, leaky, sending, loose, listless, commandless,
 * templated, unstarted, unprintable, unexampled, misgiven, unquoted: a tool that breaks one rule
 * each.
 * polling: a tool whose dry run changes the time of `.git`, which keeps the rules.
 * fixed: a remote with a fixed URL, whose mock no program can reach.
 * skilled: a tool that names its skill, which keeps the rules when its test names a skill file.
 * taking: a tool whose field takes a path from the working directory and one under the home
 * directory, which keeps the rules with a seed of its working directory.
 * shipped: a tool with a root at a fixed path, which keeps the rules.
 */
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
  output: Written,
  plan: ({ name, lang }, { files }) =>
    files.write(home.file(`friends/${name}.json`, { at: 'name', label: 'friend' }), lang),
  // a quote in the value, so the kit reads the step back through the shell's quoting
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

const small = (name: string, run: () => unknown, more: object = {}) =>
  tool({
    name: 'hello',
    version: '0.1.0',
    description: 'x',
    commands: { [name]: read({ description: 'answers', run, ...more }) },
  });

export const skilled = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  skill: 'hello',
  commands: { greet: read({ description: 'answers', output: z.object({}), run: () => ({}) }) },
});

// A forgotten debug line on stdout.
export const noisy = small(
  'chatty',
  () => {
    console.log('debug');
    return { done: true };
  },
  { output: z.object({ done: z.boolean() }) },
);

// A step to a command no tool has, written by hand.
export const unlisted = small('lost', () => ({}), {
  output: z.object({}),
  next: () => [{ description: 'goes nowhere', command: 'hello nowhere' }],
});

// A long list from a read without output, which adx refuses as a DECLARATION error.
export const unbounded = small('all', () => ({ items: Array.from({ length: 60 }, (_, i) => i) }));

// An effect that takes --replace and writes no file.
export const unwritten = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  commands: {
    touch: effect({
      description: 'touches nothing',
      example: {},
      output: z.object({ done: z.boolean() }),
      plan: () => ({ done: true }),
    }),
  },
});

// A bug in a handler.
export const broken = small(
  'crash',
  () => {
    throw new TypeError('boom');
  },
  { output: z.object({}) },
);

// A plan that writes around adx, into the working directory, so a dry run changes a file.
export const leaky = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  commands: {
    save: effect({
      description: 'saves a note',
      example: {},
      output: z.object({ saved: z.boolean() }),
      replace: false,
      plan: () => {
        writeFileSync('leak.txt', 'x');
        return { saved: true };
      },
    }),
  },
});

// A plan that moves the time of `.git` in the working directory a second on, as an editor's git
// status does while a test runs: the kit leaves `.git` out, so the dry run changes nothing.
export const polling = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  commands: {
    save: effect({
      description: 'saves a note',
      example: {},
      output: z.object({ saved: z.boolean() }),
      replace: false,
      plan: () => {
        const at = statSync('.git').mtimeMs / 1000 + 1;
        utimesSync('.git', at, at);
        return { saved: true };
      },
    }),
  },
});

// A plan that sends around adx, to the mock of its remote, so a dry run sends a POST.
export const sending = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  commands: {
    post: effect({
      description: 'posts a note',
      example: {},
      output: z.object({ posted: z.boolean() }),
      replace: false,
      plan: async () => {
        await fetch(`${process.env.HELLO_URL ?? ''}/notes`, { method: 'POST' });
        return { posted: true };
      },
    }),
  },
});

// An input that keeps fields it does not name.
export const loose = small('keep', () => ({}), {
  input: z.looseObject({ name: z.string() }),
  example: { name: 'Ada' },
  output: z.object({}),
});

const shelf = (name: string) => [{ value: `${name}-1` }];

// A field whose option alone breaks, though it lists once the other field is known.
export const listless = small('pick', () => ({}), {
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
  output: z.object({}),
});

const languages = list({
  description: 'lists the languages',
  item: z.object({ code: z.string() }),
  key: 'code',
  fields: ['code'],
  run: (_, { page }) => paged([{ code: 'en' }], page),
});
const unknownLanguage = code('UNKNOWN_LANGUAGE', 'fix', 'Use a language the list answers');

// A refusal at a field with a list that names no command for it.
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
          : refuse(unknownLanguage.at('lang').command(step('ask a person for the language'))),
    }),
  },
});

// A text field adx does not keep to one line.
export const templated = small('echo', () => ({}), {
  input: z.object({ word: z.templateLiteral([z.string()]) }),
  example: { word: 'hi' },
  output: z.object({}),
});

// A start answer that is refused.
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

// A registered schema that cannot be written as JSON: its metadata holds a bigint.
export const unprintable = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  schemas: { amount: z.object({ cents: z.number() }).meta({ example: { cents: 1n } }) },
  commands: { greet: read({ description: 'greets', output: z.object({}), run: () => ({}) }) },
});

// A command with a required field and no example.
export const unexampled = small('greet', () => ({}), {
  input: z.object({ name: z.string() }),
  output: z.object({}),
});

// A step that still needs a field, and gives another one a value it does not take.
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

/** The values of exact, which the named commands below write in other quotings, or bare. */
const exactly = (steps: string[]) =>
  tool({
    name: 'hello',
    version: '0.1.0',
    description: 'x',
    commands: {
      exact: read({
        description: 'takes one of three values',
        input: z.object({ value: z.enum(['C:\\path\\x', 'a#b~c', 'a|b']) }),
        example: { value: 'a#b~c' },
        output: z.object({}),
        run: () => ({}),
      }),
      say: read({
        description: 'names commands',
        output: z.object({}),
        run: () => ({}),
        next: () => steps.map(command => ({ description: 'takes the value', command })),
      }),
    },
  });

export const quoting = exactly([
  'hello exact --value "C:\\path\\x"',
  'hello exact --value C:\\\\path\\\\x',
  "hello exact --value 'C:\\path\\x'",
  "hello ex\\\nact --value 'a#b~c'",
  'hello exact --value "a#b~c"',
]);

// A value exact takes, left unquoted, so the shell reads its | as a pipe: no plain call, which
// adx refuses as a DECLARATION error where it writes the step.
export const unquoted = exactly(['hello exact --value a|b']);

export const fixed = remote('fixed', {
  label: 'the fixed server',
  url: 'https://fixed.example.com',
});

// The guide's take: one field reads a path from the working directory and one under the home
// directory; the seed of `here` lands in the working directory the kit makes.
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
      output: Written,
      plan: async ({ from, file }, { files }) => files.write(file, await from.text(1000)),
    }),
  },
});

// A third: a root at a fixed path, the seed directory of the fixtures, which the kit reads as it is.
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

// What must and must not compile in hello2.ts. The typecheck reads this file, and nothing runs it.
import { z } from '@honeyglass/adx/zod';
import {
  detailOf,
  dir,
  effect,
  envDir,
  id,
  inFile,
  list,
  outFile,
  paged,
  read,
  root,
  tool,
  Written,
} from '@honeyglass/adx';
import {
  blankName,
  friendFile,
  greet,
  Language,
  LANGUAGES,
  languages,
  languageValues,
  noFormal,
  noFriends,
} from './hello2.ts';

// ---- what must NOT compile ----
read({
  description: 'x',
  input: z.object({ name: z.string(), lang: z.string() }),
  example: { name: 'Ada', lang: 'de' },
  // @ts-expect-error typo in a values key
  values: { lnag: languageValues },
  output: z.object({ greeting: z.string() }),
  run: ({ name }) => ({ greeting: name }),
});
read({
  description: 'x',
  input: z.object({ name: z.string(), style: z.string() }),
  example: { name: 'Ada', style: 'x' },
  output: z.object({ greeting: z.string() }),
  run: ({ name }, { refuse }) => {
    // @ts-expect-error refusal at a field that does not exist, reported on this line
    if (name === '') return refuse(noFormal.at('styl', 'Esperanto has no formal greeting'));
    return { greeting: name };
  },
});
list({
  description: 'x',
  item: Language,
  // @ts-expect-error key is no field of the item
  key: 'kode',
  fields: ['name'],
  run: (_, { page }) => paged(LANGUAGES, page),
});
list({
  description: 'x',
  item: Language,
  key: 'code',
  // @ts-expect-error fields typo
  fields: ['nmae'],
  run: (_, { page }) => paged(LANGUAGES, page),
});
read({
  description: 'x',
  input: z.object({ lang: id() }),
  example: { lang: 'de' },
  // @ts-expect-error detailOf at a field the input does not have
  values: { lnag: detailOf(languages) },
  output: z.object({ lang: z.string() }),
  run: ({ lang }) => ({ lang }),
});
effect({
  description: 'x',
  input: z.object({ name: id(), lang: z.string() }),
  example: { name: 'ada', lang: 'de' },
  plan: {
    output: z.object({ name: z.string(), lang: z.string() }),
    run: friend => friend,
  },
  // @ts-expect-error requires names a field greet does not have
  next: friend => [greet.step({ lang: friend.lang }).requires('nmae')],
});
read({
  description: 'x',
  input: z.object({ name: z.string() }),
  example: { name: 'Ada' },
  output: z.object({ greeting: z.string() }),
  // @ts-expect-error a command has no check: its handler refuses with refuse
  check: ({ name }: { name: string }) =>
    name === '' ? [blankName.at('name', 'The name is blank')] : [],
  run: ({ name }) => ({ greeting: name }),
});
read({
  description: 'x',
  input: z.object({ name: z.string() }),
  example: { name: 'Ada' },
  output: z.object({ greeting: z.string() }),
  // @ts-expect-error nmae is no field of the input a handler gets
  run: ({ nmae }) => ({ greeting: nmae }),
});
read({
  description: 'x',
  input: z.object({ name: z.string() }),
  // @ts-expect-error example misses the required name
  example: {},
  output: z.object({ greeting: z.string() }),
  run: ({ name }) => ({ greeting: name }),
});
// @ts-expect-error a required field and no example: the kit could not probe the command
read({
  description: 'x',
  input: z.object({ name: z.string() }),
  output: z.object({ greeting: z.string() }),
  run: ({ name }) => ({ greeting: name }),
});
read({
  description: 'x',
  input: z.object({ lang: z.string().default('en') }),
  output: z.object({ greeting: z.string() }),
  run: ({ lang }) => ({ greeting: lang }),
});
read({ description: 'x', output: z.object({}), run: () => ({}) });
// @ts-expect-error a read declares output
read({ description: 'x', run: () => ({ n: 1 }) });
// @ts-expect-error invoke with a misspelled field
void greet.invoke({ nmae: 'Ada' });
// @ts-expect-error invoke reads env, mocks and seed of the samples; only the kit reads skillFile
void greet.invoke({ name: 'Ada' }, { skillFile: 'SKILL.md' });

// the old names and shapes are gone
effect({
  description: 'x',
  input: z.object({ name: id() }),
  example: { name: 'ada' },
  plan: {
    output: Written,
    // @ts-expect-error files.put was renamed files.write
    run: ({ name }, { files }) => files.put(friendFile(name), name),
  },
});
effect({
  description: 'x',
  input: z.object({ name: id() }),
  example: { name: 'ada' },
  // @ts-expect-error replace takes false or 'always'; without it the command takes --replace
  replace: true,
  plan: {
    output: z.object({ name: z.string() }),
    run: ({ name }) => ({ name }),
  },
});
const plan = { output: z.object({}), run: () => ({}) };
void effect({ description: 'x', plan }).invoke({ replace: true });
// @ts-expect-error an effect with replace: false takes no --replace
void effect({ description: 'x', replace: false, plan }).invoke({ replace: true });
// @ts-expect-error nor does one with replace: 'always'
void effect({ description: 'x', replace: 'always', plan }).invoke({ replace: true });
effect({
  description: 'x',
  input: z.object({ name: id() }),
  example: { name: 'ada' },
  plan: {
    output: Written,
    // @ts-expect-error files.update takes the limit and a function, not the new content
    run: ({ name }, { files }) => files.update(friendFile(name), name),
  },
});
tool({
  name: 'bad12',
  version: '0.1.0',
  description: 'x',
  // @ts-expect-error the skill is a name, not a URL
  skill: new URL('./SKILL.md', import.meta.url),
  commands: {},
});
// @ts-expect-error the option of a root cannot be switched off
root('bad13', envDir('HELLO_HOME'), { description: 'x', option: false });
// @ts-expect-error a root says what it holds
root('bad14', envDir('HELLO_HOME'));
const kept = root('kept', envDir('KEPT_HOME'), { description: 'holds the notes' });
// @ts-expect-error a file names its label
kept.file('a.txt');
// @ts-expect-error a file names its label
kept.file('a.txt', { at: 'name' });
// @ts-expect-error a list names the label of its entries
kept.list('notes', '.md');
// @ts-expect-error a path field names its file
inFile(kept);
// @ts-expect-error a path field names its file
outFile(kept, {});
// @ts-expect-error a path field names its directory
dir(kept);
effect({
  description: 'x',
  input: z.object({ name: id() }),
  example: { name: 'ada' },
  plan: {
    output: Written,
    // @ts-expect-error files.update takes no mode: a changed file keeps its mode
    run: ({ name }, { files }) => files.update(friendFile(name), 100, () => name, { mode: 0o644 }),
  },
});
read({
  description: 'x',
  output: z.object({}),
  // @ts-expect-error a command without input has no field to refuse at; use .issue(message)
  run: (_, { refuse }) => refuse(noFriends.at('friends', 'No friend is stored yet')),
});
// @ts-expect-error .at() always names a field
noFriends.at();

// A field named like an option adx gives the command does not compile.
list({
  description: 'x',
  // @ts-expect-error a list has --cursor from adx
  input: z.object({ cursor: z.string() }),
  example: { cursor: 'a' },
  item: Language,
  key: 'code',
  fields: ['name'],
  run: (_, { page }) => paged(LANGUAGES, page),
});
read({
  description: 'x',
  // @ts-expect-error a read has --fields from adx
  input: z.object({ fields: z.string() }),
  example: { fields: 'name' },
  output: Language,
  run: () => ({ code: 'de', name: 'German', hello: 'Hallo' }),
});
read({
  description: 'x',
  // @ts-expect-error every command has --help from adx
  input: z.object({ help: z.string() }),
  example: { help: 'x' },
  output: z.object({ help: z.string() }),
  run: ({ help }) => ({ help }),
});
// An effect has no --cursor, and no command has --version: both names are free there.
effect({
  description: 'x',
  input: z.object({ name: id(), cursor: z.string(), version: z.string() }),
  example: { name: 'ada', cursor: 'a', version: '3' },
  replace: false,
  plan: {
    output: z.object({ name: z.string(), cursor: z.string(), version: z.string() }),
    run: ({ name, cursor, version }) => ({ name, cursor, version }),
  },
});

// @ts-expect-error oneOf was renamed detailOf
import { oneOf } from '@honeyglass/adx';
// @ts-expect-error listedBy was renamed keyOf
import { listedBy } from '@honeyglass/adx';

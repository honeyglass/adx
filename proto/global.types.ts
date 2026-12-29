// What must and must not compile in global.ts. The typecheck reads this file, and nothing runs it.
import { z } from '@honeyglass/adx/zod';
import { after, detailOf, global, keyOf, list, read as plain, tool } from '@honeyglass/adx';
import { labels, noProject, project, renumber, whoami } from './global.ts';

const { read } = project;

// `global: false`: the command takes no global field.
read({
  description: 'x',
  global: false,
  output: z.object({ user: z.string(), project: z.string() }),
  // @ts-expect-error project is not an input of a command with global: false
  run: ({ project }) => ({ user: 'ada', project }),
});
read({
  description: 'x',
  global: false,
  output: z.object({}),
  // @ts-expect-error a refusal cannot point at a global field the command does not take
  run: (_, { refuse }) => refuse(noProject.at('project', 'The call names no project')),
});
// @ts-expect-error invoke takes no project for a command with global: false
whoami.invoke({ project: 'checkout-web' }, {});
// @ts-expect-error a step takes no project for a command with global: false
whoami.step({ project: 'checkout-web' });
// @ts-expect-error the own project is a number, not the global string
renumber.step({ project: 'checkout-web' });
// @ts-expect-error invoke takes the own project, a number, not the global string
renumber.invoke({ project: 'checkout-web' });

// `{ project: 'optional' }`: `run` sees `string | undefined`.
read({
  description: 'x',
  global: { project: 'optional' },
  output: z.object({ upper: z.string() }),
  // @ts-expect-error project may be undefined here
  run: ({ project }) => ({ upper: project.toUpperCase() }),
});

// the only required field is global, and global() holds its example
project.read({ description: 'x', output: z.object({}), run: () => ({}) });

// A typo in the global use does not compile.
read({
  description: 'x',
  // @ts-expect-error projekt is no global field
  global: { projekt: 'optional' },
  output: z.object({}),
  run: () => ({}),
});

// The tool takes its global input from its commands: they are all made for the same one.
const version = plain({
  description: 'x',
  output: z.object({ version: z.string() }),
  run: () => ({ version: '1.2.0' }),
});
const team = global({ input: z.object({ team: z.string() }), example: { team: 'core' } });
const members = team.read({
  description: 'names the team',
  output: z.object({ team: z.string() }),
  run: ({ team }) => ({ team }),
});
// a tool with global input, a group and an after compiles without `global`
tool({
  name: 'a',
  version: '1',
  description: 'x',
  commands: { labels, user: { whoami } },
  next: [after(whoami, () => [labels.step()])],
});
tool({
  name: 'b',
  version: '1',
  description: 'x',
  // @ts-expect-error the tool has no global: its commands carry it
  global: project,
  commands: { labels },
});
// @ts-expect-error two global inputs in one table
tool({ name: 'c', version: '1', description: 'x', commands: { labels, members } });
// @ts-expect-error a plain command beside commands of a global input
tool({ name: 'd', version: '1', description: 'x', commands: { labels, version } });
// @ts-expect-error two global inputs, the second in a group
tool({ name: 'e', version: '1', description: 'x', commands: { labels, team: { members } } });
tool({
  name: 'f',
  version: '1',
  description: 'x',
  commands: { labels },
  // @ts-expect-error an after of another global input
  next: [after(members, () => [])],
});
// A global field goes to every kind of command, so it takes no name of an option adx gives one.
global({
  // @ts-expect-error a list has --cursor from adx, and a global field reaches every list
  input: z.object({ cursor: z.string() }),
  example: { cursor: 'a' },
});
// adx gives no command --page, so a global field may take the name.
global({
  input: z.object({ page: z.number() }),
  example: { page: 1 },
});
// @ts-expect-error a tool lists its commands
tool({ name: 'tracker', version: '1.2.0', description: 'x' });
// A global field takes no key of a list: the list is made without the global.
const keys = list({
  description: 'lists the projects',
  item: z.object({ key: z.string() }),
  key: 'key',
  fields: ['key'],
  run: () => ({ items: [] }),
});
global({
  input: z.object({ project: z.string() }),
  example: { project: 'checkout-web' },
  // @ts-expect-error a global field takes no key of a list
  values: { project: keyOf(keys) },
});
global({
  input: z.object({ project: z.string() }),
  example: { project: 'checkout-web' },
  // @ts-expect-error a global field takes no key of a list, nor the detail command of one
  values: { project: detailOf(keys) },
});

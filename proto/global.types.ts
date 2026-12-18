// What must and must not compile in global.ts. The typecheck reads this file, and nothing runs it.
import { z } from 'zod';
import { detailOf, global, keyOf, list, read as plain, tool } from '@honeyglass/adx';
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

// A typo in the global use does not compile.
read({
  description: 'x',
  // @ts-expect-error projekt is no global field
  global: { projekt: 'optional' },
  output: z.object({}),
  run: () => ({}),
});

// The tool's table takes only commands built for its global.
const version = plain({
  description: 'x',
  output: z.object({ version: z.string() }),
  run: () => ({ version: '1.2.0' }),
});
tool({
  name: 'tracker',
  version: '1.2.0',
  description: 'x',
  global: project,
  // @ts-expect-error a command built without the global cannot stand in a tool with one
  commands: { version },
});
tool({
  name: 'tracker',
  version: '1.2.0',
  description: 'x',
  // @ts-expect-error a command built for a global needs a tool with that global
  commands: { labels },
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

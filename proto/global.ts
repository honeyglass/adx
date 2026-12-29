// `global` holds for every command, and one command can opt out or make a field optional.
import { z } from '@honeyglass/adx/zod';
import { code, global, id, tool } from '@honeyglass/adx';

const project = global({
  input: z.object({ project: id().describe('the project key') }),
  example: { project: 'checkout-web' },
});
// read, list and effect with the project typed into every handler
const { read } = project;
const noProject = code('NO_PROJECT', 'fix', 'Pass --project');

// Default: the global field is required and typed.
const labels = read({
  description: 'lists the labels of a project',
  output: z.object({ project: z.string(), upper: z.string() }),
  run: ({ project }) => ({ project, upper: project.toUpperCase() }),
});
labels.step({ project: 'checkout-web' });

// `global: false`: the command takes no global field.
const whoami = read({
  description: 'names the signed-in user',
  global: false,
  output: z.object({ user: z.string() }),
  run: () => ({ user: 'ada' }),
});
whoami.invoke({});
// A field of its own may have the name of a global field: its step and invoke take that field.
const renumber = read({
  description: 'gives a project its next number',
  global: false,
  input: z.object({ project: z.number() }),
  example: { project: 7 },
  output: z.object({ next: z.number() }),
  run: ({ project }) => ({ next: project + 1 }),
});
renumber.step({ project: 7 });
renumber.invoke({ project: 7 });

// `{ project: 'optional' }`: the field may be left out, and `run` sees `string | undefined`.
const projects = read({
  description: 'lists the projects, or the one given',
  global: { project: 'optional' },
  output: z.object({ only: z.string() }),
  run: ({ project }) => ({ only: project ?? 'all' }),
});
projects.invoke({});
read({
  description: 'x',
  global: { project: 'optional' },
  output: z.object({ project: z.string() }),
  run: ({ project }, { refuse }) =>
    project === undefined
      ? refuse(noProject.at('project', 'The call names no project'))
      : { project },
});

// The tool takes its global input from its commands: they are all made for the same one.
export const tracker = tool({
  name: 'tracker',
  version: '1.2.0',
  description: 'reads and files tickets',
  commands: { labels, whoami, projects },
});

// A global field takes a source in `values`.
global({
  input: z.object({ project: z.string() }),
  example: { project: 'checkout-web' },
  values: { project: () => [{ value: 'checkout-web' }] },
});

export { labels, noProject, project, renumber, whoami };

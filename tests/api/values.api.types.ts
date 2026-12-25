import { z } from 'zod';
import { detailOf, effect, existing, global, keyOf, list, requires, read } from '@honeyglass/adx';
import type { PossibleValue, Source } from '@honeyglass/adx';

const project = global({
  input: z.object({ project: z.string() }),
  example: { project: 'web' },
  values: { project: () => [{ value: 'web' }] },
});

const toValues = (names: string[]): PossibleValue[] => names.map(value => ({ value }));

// @ts-expect-error id is no key of a possible value
export const extraKey: PossibleValue = { value: 'a', id: 1 };
// @ts-expect-error a description is a text
export const noText: PossibleValue = { value: 'a', description: 5 };

type Fields = { project: string; team: string };
export const milestones: Source<Fields> = async ({ project, team }) => {
  if (project === undefined && team === undefined) return requires('project', 'team');
  if (team === undefined) return requires('team');
  return toValues([`${project}/${team}`]);
};
export const typo: Source<Fields> = async ({ project }) =>
  // @ts-expect-error tema is no field the source reads
  project === undefined ? requires('project', 'tema') : toValues([]);
// @ts-expect-error requires takes at least one field
requires();

const wrappedMilestones = requires(['project', 'team'], async ({ project, team }) => [
  { value: `${project}/${team}/m1` },
]);
read({
  description: 'x',
  input: z.object({ project: z.string(), team: z.string(), milestone: z.string() }),
  example: { project: 'a', team: 'b', milestone: 'c' },
  values: { milestone: wrappedMilestones },
  output: z.object({}),
  run: () => ({}),
});
// @ts-expect-error a need that depends on a value is a source that returns requires()
requires(['project'], () => requires('project'));
read({
  description: 'x',
  input: z.object({ project: z.string(), label: z.array(z.string()), milestone: z.string() }),
  example: { project: 'a', label: [], milestone: 'c' },
  values: { milestone: requires(['project'], ({ project }) => [{ value: project.toUpperCase() }]) },
  output: z.object({}),
  run: () => ({}),
});
read({
  description: 'x',
  input: z.object({ project: z.number(), milestone: z.string() }),
  example: { project: 1, milestone: 'c' },
  // @ts-expect-error the source reads project as text, the command takes a number
  values: { milestone: requires(['project'], ({ project }) => [{ value: project.toUpperCase() }]) },
  output: z.object({}),
  run: () => ({}),
});
read({
  description: 'x',
  input: z.object({ milestone: z.string() }),
  example: { milestone: 'c' },
  // @ts-expect-error the source needs a field the command does not take
  values: { milestone: wrappedMilestones },
  output: z.object({}),
  run: () => ({}),
});

const input = z.object({ team: z.string(), milestone: z.string() });

project.effect({
  description: 'x',
  input,
  example: { team: 'web', milestone: 'q3' },
  values: { team: () => toValues(['web']), milestone: milestones },
  plan: {
    output: z.object({}),
    run: () => ({}),
  },
});
project.effect({
  description: 'x',
  input,
  example: { team: 'web', milestone: 'q3' },
  values: {
    // @ts-expect-error tema is no field of this command
    milestone: ({ project }) =>
      project === undefined ? requires('project', 'tema') : toValues([]),
  },
  plan: {
    output: z.object({}),
    run: () => ({}),
  },
});
const other: Source<{ region: string }> = ({ region }) =>
  region === undefined ? requires('region') : toValues([]);
effect({
  description: 'x',
  input,
  example: { team: 'web', milestone: 'q3' },
  // @ts-expect-error region is no field of this command
  values: { milestone: other },
  plan: {
    output: z.object({}),
    run: () => ({}),
  },
});

project.effect({
  description: 'x',
  input: z.object({ name: z.string() }),
  example: { name: 'ada' },
  values: { name: existing(({ project }) => (project === undefined ? [] : [`${project}-ada`])) },
  plan: {
    output: z.object({}),
    run: () => ({}),
  },
});
// @ts-expect-error existing answers names, not possible values
existing(() => toValues(['ada']));

const languages = list({
  description: 'x',
  item: z.object({ code: z.string() }),
  key: 'code',
  fields: [],
  run: () => ({ items: [] }),
});
read({
  description: 'x',
  input: z.object({ code: z.string() }),
  example: { code: 'de' },
  values: { code: detailOf(languages) },
  output: z.object({ code: z.string() }),
  run: ({ code }) => ({ code }),
});
read({
  description: 'x',
  input: z.object({ code: z.string() }),
  example: { code: 'de' },
  // @ts-expect-error kode is no field of this command
  values: { kode: keyOf(languages) },
  output: z.object({ code: z.string() }),
  run: ({ code }) => ({ code }),
});
const greet = read({ description: 'x', output: z.object({}), run: () => ({}) });
// @ts-expect-error a read is no list
keyOf(greet);
// @ts-expect-error a value with an item and a step that no list() made is no list
keyOf({ item: z.object({}), step: () => greet.step() });

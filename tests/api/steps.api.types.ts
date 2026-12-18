/**
 * What must and must not compile with the built steps, after, hint, step and schema.
 *
 * The typecheck reads this file, and nothing runs it.
 *
 * @example pnpm run typecheck
 */
import { z } from 'zod';
import { after, code, effect, global, hint, read, schema, step, tool } from '@honeyglass/adx';
import type { Step } from '@honeyglass/adx';

const unknownRecipe = code('UNKNOWN_RECIPE', 'fix', 'Use a recipe the book has');
const recipes = () => [{ value: 'bread' }];

const show = read({
  description: 'x',
  input: z.object({ book: z.string(), menu: z.string().optional(), recipe: z.string() }),
  values: { recipe: recipes },
  output: z.object({ book: z.string() }),
  run: ({ book }) => ({ book }),
});
const add = effect({
  description: 'x',
  input: z.object({ book: z.string(), recipe: z.string() }),
  output: z.object({ book: z.string(), fits: z.boolean() }),
  plan: ({ book }) => ({ book, fits: true }),
});
const move = effect({
  description: 'x',
  input: z.object({ book: z.string(), id: z.string(), page: z.number() }),
  output: z.object({ book: z.string(), fits: z.boolean() }),
  plan: ({ book }) => ({ book, fits: false }),
});
const init = effect({
  description: 'x',
  input: z.object({ book: z.string() }),
  output: z.object({}),
  plan: () => ({}),
});

// An issue holds its step in next.
const noFriends = code('NO_FRIENDS', 'fix', 'Add a friend first');
// @ts-expect-error an issue has no method command: its step is given with next
noFriends.issue('No friend is stored').command(add.step());

// A step names fields of its command, gives some, and needs an optional one only by name.
export const steps: Step[] = [
  show.step({ book: 'baking' }),
  show.step().requires('menu'),
  step('upload the file by hand'),
  schema.step('menu set'),
];
// @ts-expect-error books is no field of show
show.step({ books: 'baking' });

// Only command.step(), schema.step() and step() make a step.
read({
  description: 'x',
  output: z.object({}),
  run: () => ({}),
  // @ts-expect-error a step is made by command.step(), schema.step() or step(), not by hand
  next: () => [{ description: 'greets one person', command: 'hello greet --lang de' }],
});
// @ts-expect-error an issue takes no step written by hand either
noFriends.issue('No formal greeting').next({ description: 'x', command: 'hello greet' });
effect({
  description: 'x',
  input: z.object({ book: z.string() }),
  output: z.object({}),
  applied: z.object({}),
  plan: () => ({}),
  apply: () => ({}),
  // @ts-expect-error verify takes no step written by hand either
  verify: () => ({ description: 'shows the book', command: 'hello show' }),
});
tool({
  name: 'hello',
  version: '0.1.0',
  description: 'x',
  commands: { show },
  // @ts-expect-error start takes no step written by hand either
  start: () => [{ description: 'shows the book', command: 'hello show' }],
});
// @ts-expect-error nmae is no field of show
show.step().requires('nmae');

// A step carries a field of the refused call, and only a field of its own command.
hint(unknownRecipe, () => show.step().carry('book', 'menu'));
// @ts-expect-error show has no field books
hint(unknownRecipe, () => show.step().carry('books'));

// A step lists the values of a field, and only of a field with a source in `values`.
hint(unknownRecipe, () => show.step().carry('book').lists('recipe'));
// @ts-expect-error show has no field recipes
hint(unknownRecipe, () => show.step().lists('recipes'));
// @ts-expect-error move has a field id, and no source for it
hint(unknownRecipe, () => move.step().lists('id'));
// @ts-expect-error a step that gives recipe a value cannot also list it
hint(unknownRecipe, () => show.step({ recipe: 'bread' }).lists('recipe'));
// @ts-expect-error a field the step still needs is not one it lists
hint(unknownRecipe, () => show.step().requires('recipe').lists('recipe'));
// @ts-expect-error a field the step lists is not one it still needs
hint(unknownRecipe, () => show.step().lists('recipe').requires('recipe'));

// A hint names a command, so a step for the person does not compile, nor a step to schema.
// @ts-expect-error a step from step() has no command
hint(unknownRecipe, () => step('ask an admin'));
// @ts-expect-error a step to schema is no step to a command of the tool
hint(unknownRecipe, () => schema.step('menu'));
// @ts-expect-error a hint takes the code, not its name
hint('UNKNOWN_RECIPE', () => show.step());
// @ts-expect-error a hint stands for a code, not for one issue of it
hint(unknownRecipe.issue(), () => show.step());

// after gets the answer of the real run and the input of its command, or of every listed one.
after(add, ({ fits }, { recipe }) => (fits ? [show.step({ recipe })] : []));
// @ts-expect-error fist is no field of the answer of add
after(add, ({ fist }) => [show.step({ book: fist })]);
after([add, move], (result, { book }) => (result.fits ? [show.step({ book })] : []));
// @ts-expect-error init answers no fits, so the function does not fit every command
after([add, init], result => (result.fits ? [show.step()] : []));
// @ts-expect-error move has no field recipe, so the function does not fit every command
after([add, move], (_, { recipe }) => [show.step({ recipe })]);
// @ts-expect-error a list names one command at least
after([], () => []);
// @ts-expect-error a list takes commands, not objects that look like one
after([{ name: 'x' }], () => []);

// A global field reaches the input of after only for a command that takes it.
const project = global({ input: z.object({ project: z.string() }), example: { project: 'web' } });
const tickets = project.read({
  description: 'x',
  output: z.object({ project: z.string() }),
  run: ({ project }) => ({ project }),
});
const whoami = project.read({
  description: 'x',
  global: false,
  output: z.object({ user: z.string() }),
  run: () => ({ user: 'ada' }),
});
after(tickets, (_, { project }) => [tickets.step({ project })]);
// @ts-expect-error whoami takes no project
after(whoami, (_, { project }) => [tickets.step({ project })]);

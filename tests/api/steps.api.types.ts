/**
 * What must and must not compile with the built steps, after, step and schema.
 *
 * The typecheck reads this file, and nothing runs it.
 *
 * @example pnpm run typecheck
 */
import { z } from 'zod';
import { after, code, effect, global, read, schema, step, tool } from '@honeyglass/adx';
import type { Step } from '@honeyglass/adx';

const unknownRecipe = code('UNKNOWN_RECIPE', 'fix', 'Use a recipe the book has');
const recipes = () => [{ value: 'bread' }];

const show = read({
  description: 'x',
  input: z.object({ book: z.string(), menu: z.string().optional(), recipe: z.string() }),
  example: { book: 'baking', recipe: 'bread' },
  values: { recipe: recipes },
  output: z.object({ book: z.string() }),
  run: ({ book }) => ({ book }),
});
const add = effect({
  description: 'x',
  input: z.object({ book: z.string(), recipe: z.string() }),
  example: { book: 'baking', recipe: 'bread' },
  plan: {
    output: z.object({ book: z.string(), fits: z.boolean() }),
    run: ({ book }) => ({ book, fits: true }),
  },
});
const move = effect({
  description: 'x',
  input: z.object({ book: z.string(), id: z.string(), page: z.number() }),
  example: { book: 'baking', id: 'bread', page: 1 },
  plan: {
    output: z.object({ book: z.string(), fits: z.boolean() }),
    run: ({ book }) => ({ book, fits: false }),
  },
});
const init = effect({
  description: 'x',
  input: z.object({ book: z.string() }),
  example: { book: 'baking' },
  plan: {
    output: z.object({}),
    run: () => ({}),
  },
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
  example: { book: 'baking' },
  plan: {
    output: z.object({}),
    run: () => ({}),
  },
  apply: {
    output: z.object({}),
    run: () => ({}),
    // @ts-expect-error verify takes no step written by hand either
    verify: () => ({ description: 'shows the book', command: 'hello show' }),
  },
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
after(unknownRecipe, () => [show.step().carry('book', 'menu')]);
// @ts-expect-error show has no field books
after(unknownRecipe, () => [show.step().carry('books')]);

// A step lists the values of a field, and only of a field with a source in `values`.
after(unknownRecipe, () => [show.step().carry('book').lists('recipe')]);
// @ts-expect-error show has no field recipes
after(unknownRecipe, () => [show.step().lists('recipes')]);
// @ts-expect-error move has a field id, and no source for it
after(unknownRecipe, () => [move.step().lists('id')]);
// @ts-expect-error a step that gives recipe a value cannot also list it
after(unknownRecipe, () => [show.step({ recipe: 'bread' }).lists('recipe')]);
// @ts-expect-error a field the step still needs is not one it lists
after(unknownRecipe, () => [show.step().requires('recipe').lists('recipe')]);
// @ts-expect-error a field the step lists is not one it still needs
after(unknownRecipe, () => [show.step().lists('recipe').requires('recipe')]);

// An after for a code takes the code itself, and its function gets nothing.
// @ts-expect-error an after takes the code, not its name
after('UNKNOWN_RECIPE', () => [show.step()]);
// @ts-expect-error an after stands for a code, not for one issue of it
after(unknownRecipe.issue('The book has no such recipe'), () => [show.step()]);
// @ts-expect-error a code gives its function no result and no input
after(unknownRecipe, (_, { book }) => [show.step({ book })]);
// @ts-expect-error a list mixes no code with a command
after([unknownRecipe, add], () => [show.step()]);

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

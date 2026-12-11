---
description: "Take input that is a list of objects: refuse the one part that is wrong by its path, and register a schema the caller writes, which the schema command prints."
example: "proto/examples/parts.ts"
task: "Build a tool hello whose command greets each person of a list in their language and refuses the one person that is wrong by its path in the list."
---

# Input that has parts

`hello greet-all` greets several people in one call. Its input is a list of objects, so it goes in through `--input`. Two new parts:

- **A path below a field**: `.at()` takes a list in place of a field. The first part is the field, and each further part is a key or an index. So an issue names the one part that is wrong.
- **A registered schema**: a schema that a caller writes and no command takes whole. The tool registers it under a name, and `schema` prints it.

`greet-all` greets each person of a list in their language, refuses a name given twice, and lists the schema of one person. The whole tool is `proto/examples/parts.ts` in adx's repository; save it as `hello.ts`:

```ts
import { z } from 'zod';
import { code, read, tool } from '@honeyglass/adx';

const hellos = { en: 'Hello', de: 'Hallo', eo: 'Saluton' };

// One person to greet, as a caller writes it. No command takes it whole, so the tool lists it.
const Person = z.object({
  name: z.string().describe('who to greet'),
  lang: z.enum(['en', 'de', 'eo']).default('en').describe('the language code'),
});

const twice = code('NAME_TWICE', 'fix', 'Name each person once');

const greetAll = read({
  description: 'greets several people',
  input: z.object({ people: z.array(Person).describe('the people to greet') }),
  example: { people: [{ name: 'Ada', lang: 'de' }] },
  check: ({ people }) =>
    people.flatMap((person, i) =>
      people.findIndex(p => p.name === person.name) < i
        ? [twice.at(['people', i, 'name'], `${person.name} is named twice`)]
        : [],
    ),
  run: ({ people }) => ({
    greetings: people.map(person => `${hellos[person.lang]}, ${person.name}!`),
  }),
});

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  schemas: { person: Person },
  commands: { 'greet-all': greetAll },
});

// The flat form stays: an issue at the field itself.
twice.at('people');

export { Person, twice }; // for parts.types.ts
if (import.meta.main) await hello.main();
```

```console
$ hello greet-all --input '{"people":[{"name":"Ada","lang":"de"},{"name":"Bob","lang":"eo"}]}'
greetings  ["Hallo, Ada!","Saluton, Bob!"]
```

One person is such a registered schema. The command takes a list of them:

```ts
const Person = z.object({
  name: z.string().describe('who to greet'),
  lang: z.enum(['en', 'de', 'eo']).default('en').describe('the language code'),
});

const twice = code('NAME_TWICE', 'fix', 'Name each person once');

const greetAll = read({
  description: 'greets several people',
  input: z.object({ people: z.array(Person).describe('the people to greet') }),
  example: { people: [{ name: 'Ada', lang: 'de' }] },
  check: ({ people }) =>
    people.flatMap((person, i) =>
      people.findIndex(p => p.name === person.name) < i
        ? [twice.at(['people', i, 'name'], `${person.name} is named twice`)]
        : [],
    ),
  run: ({ people }) => ({
    greetings: people.map(person => `${hellos[person.lang]}, ${person.name}!`),
  }),
});
```

The tool lists the schema in `schemas`, under the word that names it:

```ts
export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  schemas: { person: Person },
  commands: { 'greet-all': greetAll },
});
```

**A name given twice.** The schema cannot say that rule, so `check` does, and it points at the second place the name stands:

```console
$ hello greet-all --input '{"people":[{"name":"Ada"},{"name":"Bob"},{"name":"Ada"}]}' | jq -c '.issues[0] | {code, path}'
{"code":"NAME_TWICE","path":"people.2.name"}
```

- The answer writes the path with dots. An index is a number in the list and in the path.
- The first part is checked like a flat path: `.at(['persons', 2, 'name'])` does not compile, in `check` and in `refuse`.
- The flat form stays. `.at('people')` is the issue at the field itself.
- When the field has a source, an issue at one item of a field that holds a list, such as `labels.1`, gets the command that lists the values, since the list says what each item may be. An issue at a deeper part gets no command from that source: the list does not help with it. A `hint` for its code, or a `.command()` at the issue, still names one.

**A registered schema in `schema`.** `hello schema` lists the registered schemas beside the commands, and `hello schema person` prints one as JSON Schema:

```console
$ hello schema | jq -c '.result.schemas'
["person"]
$ hello schema person | jq -c '.result.schema.required'
["name"]
```

**A part that fails its schema.** adx refuses it with `INVALID_INPUT`, at the same kind of path. The part lies inside a registered schema, so the command of the issue shows that schema, not the whole input of the command:

```console
$ hello greet-all --input '{"people":[{"name":"Ada","lang":"xx"}]}' | jq -c '.issues[0] | {code, path, command}'
{"code":"INVALID_INPUT","path":"people.0.lang","command":"hello schema person"}
```

- adx knows the part by the schema value: the same `Person` stands in `schemas` and in the input.
- The whole input of a command needs no registered schema. `hello schema greet-all` prints it already.
- A registered schema is also the place for a file that someone edits by hand, so that `schema` shows what the file may hold.
- A key of `schemas` is one word, and a registered schema and a command cannot share a word. That is a `DECLARATION` error at startup.
- The start answer does not list registered schemas and holds no data of the tool: it names the commands and the first steps. Data comes from a command.

**A part only the handler can check.** Some parts have a schema that depends on stored data. Say a friend is a colleague or a relative, and what a caller says about a friend depends on that kind. This `hello` and the rest of this page stand in `proto/examples/check.ts`:

```ts
// What a caller says about a friend, by the kind of friend. No command takes one whole.
const Colleague = z.object({ team: z.string().describe('the team you share') });
const Relative = z.object({ relation: z.string().describe('such as aunt or cousin') });
const ABOUT = { colleague: Colleague, relative: Relative };
```

The schema of the input cannot know the kind, so it says `z.unknown()` for `about`. The handler checks the part with `check`, once it has read the friend:

```ts
plan: async ({ name, about }, { files, refuse }) => {
  const friend = await friendFile(name).json(LIMIT, Friend);
  // The stored kind picks the schema, so the schema of the input cannot check this part.
  const said = check(ABOUT[friend.kind], about, ['about']);
  if (said.issues !== null) return refuse(...said.issues);
  const described = JSON.stringify({ ...friend, about: said.data });
  return files.update(friendFile(name), LIMIT, () => described);
},
```

Once ada is stored as a colleague, her team must be text:

```console
$ hello friends add --name ada --kind colleague | jq -c '.applied'
true
$ hello friends describe --name ada --input '{"about":{"team":7}}' | jq -c '.issues[0] | {code, path, command}'
{"code":"INVALID_INPUT","path":"about.team","command":"hello schema colleague"}
```

- `check(schema, value, path)` answers `{ data, issues }`: the checked value with `issues: null`, or `data: null` with at least one issue.
- Every issue has the code `INVALID_INPUT`, as the issues of adx's own check have. It stands at the path you give, plus the place inside the part.
- The path is a list that starts with a field of the command, as for `.at()`.
- The tool lists `colleague` and `relative` in `schemas`, so the command of the issue shows that schema. For a schema the tool does not list, the command shows the input of the command that ran.
- `check` refuses nothing. The handler returns `refuse(...)`, and one `refuse` takes the issues of several checks.

A checked schema the tool does not list can name a listed one, with a fourth argument. `friends card` checks a card against the schema the kind of the friend takes: a colleague gets 80 characters, a relative 400. The tool lists no card per kind, but it lists `card`, which shows both:

```ts
const said = check(CARD_BY_KIND[friend.kind], card, ['card'], { as: Card });
```

- `as` takes a schema the tool lists in `schemas`, the value itself and not its name.
- The command of every issue then shows that schema: here `hello schema card`.
- `as` changes the command only. The value is still checked against the first argument.

**A step to `schema`.** A step comes from a command, and `schema` is adx's own command. `schema.step(name)` is the step to it. `friends add` first names the schema the next call takes, and then that call:

```ts
next: (_, { name, kind }) => [schema.step(kind), describe.step({ name })],
```

```console
$ hello friends add --name ada --kind colleague | jq -r '.next[].command'
hello schema colleague
hello friends describe --name ada
```

- The name is a registered schema or a command, as a caller writes it after `schema`.
- A name `schema` does not know is a `DECLARATION` error. adx checks the step of a `hint` at startup. A step that a function makes while a call runs, in `start`, `next`, `after` or at an issue, it checks when the call writes the step.

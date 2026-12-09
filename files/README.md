# files/

Roots and files: the directories a tool may use, the paths a call names, and the writes of a plan.

A root is a directory a tool declares, with where it lies: below a variable the person can set, such
as `HELLO_HOME`, at the nearest directory up that holds a marker file, at the working directory, or
at a fixed path. Each call finds its roots, and `paths.ts` checks every path where the file is
opened, so no path leads out of its root. The plan of an `effect` stages its writes: nothing is
written before the plan returns, and nothing on a dry run.

files/ imports only `#core`; Zod enters through `fields.schema.ts`, which makes the field schemas
`dir`, `inFile`, `outFile`, `id` and `multiline`.

## Example

```ts
const home = root('home', envDir('HELLO_HOME'), { description: 'holds the friends' });
const note = inFile(home, { label: 'note' });
```

The guide: [the data directory](../docs/guide.md#4-the-data-directory) and
[files the call names](../docs/guide.md#files-the-call-names).

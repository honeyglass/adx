# tool/

The shell of adx: it puts the features together into a tool.

`tool()` takes the commands of a tool with its roots, remotes, programs, stored kinds and schemas,
and gives each command the words that call it, the sources of its fields, the roots of the tool and
the send of `apply`. One call routes the arguments to `schema`, adx's own command, to a command, to
the start answer of the tool called alone, to a group, or to `--version`. It answers in the form
`--output` forces, else as text at a terminal and as JSON in a pipe. `--help` of a command answers
what `schema <command>` answers, and its help text at a terminal. `main()` runs one call as a
program and loads `node/` only then. A call inside the process takes a command and its input object,
with the options of adx as fields of that object, in place of the arguments, and answers in the
surroundings its caller hands in, and in the form its caller writes.

tool/ combines features: it imports `#core` and the features. The root's `index.ts` passes `tool`
on to the authors of tools.

## Example

```ts
export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  commands: { greet },
});

if (import.meta.main) await hello.main();
```

The guide: [one tool, one file](../docs/guide.md#one-tool-one-file) and
[what every tool gets](../docs/guide.md#6-what-every-tool-gets).

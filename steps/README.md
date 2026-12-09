# steps/

The steps of adx: what a success names next, and the command that helps with a refusal.

A step is a next move written into the answer: a command line an agent runs word for word, with
the fields it still needs, or a step for the person, which has a description and no command. A
hint of the tool names the command that helps with one code. A step to `schema` points at adx's
own command.

steps/ imports only `#core`.

## Example

```ts
const upload = step('upload the file in the web console');
```

The guide: [next steps](../docs/guide.md#next-steps) and
[refusing bad input with a hint](../docs/guide.md#refusing-bad-input-with-a-hint).

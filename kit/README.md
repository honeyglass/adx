# kit/

The test kit, the door of `@honeyglass/adx/test`: one whole call of a tool in the process of a test,
the mocks of its remotes and programs, and the check of a whole tool against the Agent DX rules.

`run` makes one call of a tool, from the arguments to the exit code, in scratch directories, so a
test never touches the person's data. `conformance` checks every command of a tool, in the process
or as a real program, and runs each check as a subtest. `adxcheck` runs the checks of conformance
against a program, as a report or a refusal; `bin/adxcheck.ts` calls it through `cli/`. Each
function loads `node/` only when it runs, so importing the kit loads no module of Node.

kit/ combines features: it imports `#core`, the features it checks and `#tool`. Zod enters through
`answer.schema.ts`, which reads what a tool answers and checks each answer against the answer
schema its command shows.

## Example

```ts
test('hello keeps the agent rules', t => conformance(t, hello));

const { exitCode, stdout } = await run(hello, ['--version']);
```

The guide: [testing your tool](../docs/guide.md#testing-your-tool).

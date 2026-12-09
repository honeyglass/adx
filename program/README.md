# program/

Programs: the programs a tool declares and runs, and their mocks in a test.

A tool declares a program once, with the paths it is found at, how long a run may take, how many
bytes it may answer, and the codes of a missing program, a failed run and a timeout. Each run
starts in a fresh directory; the handler names its arguments and the files it puts in. In a test,
a mock stands in for the program, in the process of the test or in a tool the test kit starts as a
program.

program/ imports only `#core`; Zod enters through `served.schema.ts`. Node's processes are reached
through the port in core/, which `node/` fills.

## Example

```ts
export const soffice = program('soffice', {
  label: 'LibreOffice',
  paths: ['/Applications/LibreOffice.app/Contents/MacOS/soffice', '/usr/bin/soffice'],
  timeout: 120_000,
  bytes: 20_000_000,
  codes: { missing: notInstalled, failed: conversionFailed, timeout: tooSlow },
});
```

The guide: [running a program](../docs/guide.md#running-a-program).

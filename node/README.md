# node/

The adapter to Node: the one directory that imports a module of Node or uses a name only Node's
types declare, and the door of `@honeyglass/adx/node`.

What one call gets from Node passes through here: its arguments, stdin, and whether stdout is a
terminal. So does what it leaves: its answer on stdout, a bug on stderr, and its exit code. Here
also stand the file system, the network and the programs of the system, each behind a port that
core/ declares, and what the test kit needs of Node: scratch directories, a tool run as a real
program, and a server for the mocks of its remotes.

node/ imports only `#core`; RxJS enters through `network.rxjs.ts`. `tool/` and `kit/` load it with
`await import('#node')` where a function needs it, so importing `@honeyglass/adx` or
`@honeyglass/adx/test` loads no file of node/. `@honeyglass/adx/node` is no part of the API: adx's
own tests use it, and it can change without notice.

## Example

```ts
const node = await import('#node');
const around = node.around();
const out = node.output();
```

This is how `tool/tool.main.ts` starts one call of a tool.

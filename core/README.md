# core/

What every feature of adx shares: the answer and its exit codes, issues and refusals, the codes that
core/ or two features raise, and the types and ports the features meet at.

A feature imports `#core` and nothing of another feature, so whatever two features need stands
here: the answer every call writes, the `Refused` that carries the issues of a refusal, the steps an
answer names, and the types of a command, a root, a remote and a program. Where adx reaches the
system, core/ holds the port, such as the network a remote sends through, and `node/` holds the
adapter behind it.

core/ imports only core/. RxJS enters through `remote.rxjs.ts`, Zod through the `*.schema.ts` files,
and `unbash` through `words.unbash.ts`.

## Example

```ts
const blankName = code('BLANK_NAME', 'fix', 'Pass a name with a letter in it');
const issue = blankName.at('name');
```

A code is declared once, with its action and hint, and raised as an issue at a field.

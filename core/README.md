# core/

What every feature of adx shares: the answer and its exit codes, issues and refusals, the codes that
core/ or two features raise, and the types and ports the features meet at.

A feature imports `#core` and nothing of another feature, so whatever two features need stands
here: the answer every call writes, the `Refused` that carries the issues of a refusal, the steps an
answer names, and the types of a command, a root, a remote and a program. Only core/ makes a step,
so a step names a command that exists, and core/ resolves the steps that need no call: a step for
the person, a step to a call of adx's own, and adx's own steps to `schema` and to the fields of an
answer; steps/ resolves a step to a command, or to `schema` by a name an author gives, for its
call. core/ writes no step in the form of a way: each way writes an answer with
`writtenAnswer` and its own writer, such as the command line, which writes a step as a line.
Where adx reaches the system, core/ holds the port, such as the network a remote sends through,
and `node/` holds the adapter behind it. While a call answers a refusal, core/ holds each request
back and records it once for the whole call, and for each call around it. From then on no source
in `values` of that call gives an issue of the refusal its list, or lets its step carry a value,
since a source may hide the hold or share the request of another. A hold by itself refuses no live
call, which can ask the server itself; a refusal of that call names no list a source answered after
the hold.

An issue names values of its field only from a list adx holds when it writes the issue: the whole
list up to 50 values, and none of a longer one. Only adx gives them, with `withValues`; the parts an
author hands `new Issue(…)` hold none.

core/ imports only core/. Zod enters through the `*.schema.ts` files,
and `unbash` through `words.unbash.ts`.

## Example

```ts
const blankName = code('BLANK_NAME', 'fix', 'Pass a name with a letter in it');
const issue = blankName.at('name', 'The name holds no letter');
```

A code is declared once, with its action and hint, and raised as an issue at a field.

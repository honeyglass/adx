---
description: "See how an agent learns a tool from four answers it gives, name the tool's agent skill, and see what the test kit checks of the skill file."
example: "proto/examples/schema.ts"
task: "Build a tool hello with one command greet that names its agent skill hello, so an agent learns the tool from what the tool itself answers."
---

# The tool explains itself

A tool built on adx holds no guide text and no free help text. An agent learns it from four answers, all made from your declarations:

- The tool alone names its commands and the first steps (`start`).
- `hello schema` names every command, every code with its action and hint, and what each action asks the caller to do.
- Every success names its next steps.
- Every refusal names the fix, and a command that helps.

Here `hello` has one command and names its skill; adx makes the four answers from that. The whole tool is `proto/examples/schema.ts` in adx's repository; save it as `hello.ts`:

```ts
import { z } from 'zod';
import { read, tool } from '@honeyglass/adx';

const greet = read({
  description: 'greets one person',
  input: z.object({ name: z.string().describe('who to greet') }),
  example: { name: 'Ada' },
  run: ({ name }) => ({ greeting: `Hello, ${name}!` }),
});

export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  skill: 'hello',
  commands: { greet },
  start: () => [greet.step()],
});

if (import.meta.main) await hello.main();
```

```console
$ hello
hello 0.1.0: greets people

Commands:
  greet   greets one person

Next:
  hello greet   greets one person; requires name
```

```console
$ hello schema | jq -c '.result.actions.ask, .result.codes[0]'
{"exitCode":1,"description":"only the person can solve it: stop and ask"}
{"code":"UNKNOWN_COMMAND","action":"fix","hint":"Use a command the tool lists"}
```

What is no step belongs in an agent skill: when to use the tool, the flow of a typical task, when to stop and ask the person. A skill is a Markdown manual for agents. It is the one Agent DX rule adx does not build in: the skill is yours, and the tool never opens, embeds or prints it.

A tool can name its skill with `skill`, the name of the skill: lowercase letters, digits and hyphens, from a letter or digit on, at most 64 characters, as Claude Code names skills. Any other form is a `DECLARATION` error at startup. So is every other name of the tool without its form, since the names end up in paths and command lines: the tool's name has the form of a skill name, a root and a stored kind are letters, digits and `-`, a code is capital letters, digits and `_`, and a variable letters, digits and `_`, no digit first. The version is a token of RFC 9110, such as `0.1.0` or `2.1.0-rc.1`: letters, digits and ``!#$%&'*+-.^_`|~``, no space, since every request names it in `user-agent`. No root is named like an option of adx, such as `input`, which it would hide. The skill lies where Claude Code looks for it, `~/.claude/skills/<name>/SKILL.md`, and the tool's own install puts it there. The tool of every page so far, in full, stands in `proto/hello2.ts`; this is its table. `count` is one more command of the group `friends`: it counts the friends.

```ts
export const hello = tool({
  name: 'hello',
  version: '0.1.0',
  description: 'greets people',
  skill: 'hello',
  roots: [home],
  commands: {
    greet,
    languages,
    language,
    friends: { add, count },
  },
  start: async () => {
    const friends = await friendNames();
    return friends.length === 0 ? [add.step()] : [greet.step()];
  },
});
```

```console
$ hello | jq -c '.result | {name, skill}'
{"name":"hello","skill":"hello"}
```

Without `skill`, the start answer shows `"skill": null`, and nothing is checked. With it, the test names the repository's `SKILL.md` in `samples.skillFile`, relative to the test's working directory; a test that names none fails the check. The test kit copies the file into a scratch home at `.claude/skills/<name>/SKILL.md`, finds it there by its name, reads its start and checks two facts: the file exists, and it is a skill, which means it starts with a frontmatter that has `name` and `description`:

```markdown
---
name: hello
description: Greets people in their language. Use it when the user wants a greeting.
---
```

The kit does not read the commands, options or codes in the file. If you want a test that checks the manual against the tool, write it yourself.

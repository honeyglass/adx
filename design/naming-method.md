# How the naming list was made

This file records how `design/naming.md` was made on 2026-12-07, and what a review of that run
found, so the same work can be repeated for a project that already exists, and so a skill can be
written from it. Keep this file until that skill exists; it is not deleted with `naming.md`.

The sections "The steps" to "The briefs" say what to do. The section "What this run did
differently" says where the run on adx fell short of them.

## What the work answers

For every name a project gives to something (a function, an option, a method, a type, a code, a
command-line option, a word of its output, a text label, a variable): what does the name mean,
and is it the word developers commonly use for that thing?

The result is one list with a row per name: the name today, what it means or does, the name
well-known projects use, and an empty column for the person's yes or no. The person decides.
The research delivers evidence and never renames by itself.

## What the skill takes and gives

- **Takes:** the repository; the kinds of names in scope; the names that are fixed from outside;
  the folder for its files.
- **Gives:** the inventory, the research reports with their sources, and the list. All three are
  working files. The list and the reports are deleted once the renaming is done; the naming
  rule is written before that.
- **Stops and asks the person:** after the inventory (is the scope right?); before the research
  (the areas, the comparison lists and the cost); at every row where two areas disagree; before
  the first rename.

| Size of the project | Inventory | Research |
| :-- | :-- | :-- |
| Up to about 50 names | one agent | one agent, one comparison list |
| Some hundred names (adx: about 430) | two agents, same brief | one agent per area |
| Thousands of names | by package, public names first | by concept, not by name: one row per concept, with the places that use it |

One address is fetched once and shared: in the run on adx, nine addresses were fetched by two or
three agents.

## How the skill uses the naming rule

The naming rule of the last step is the one new projects follow. The skill for an existing
project reads that same rule, so nothing is researched twice (the person, 2026-12-07):

- The skill first checks every name of the inventory against the rule. Where the rule decides,
  the row gets its result from the rule, with the line of the rule as its source.
- Only the names the rule does not decide go into the research.
- What that research finds for a new kind of name is proposed to the person as an addition to
  the rule, so the next project needs no research for it.
- The rule and the skill never hold the same sentence twice: the skill names the rule file and
  reads it.

## The steps

1. **Scope.** The person confirms which kinds of names are in scope. The kinds differ by
   project: a library has exports; a command-line tool has options and codes; an app has routes,
   components, events and translation keys; a service has endpoints, config keys, columns and
   metrics. Internal names (local variables, file and folder names) are in scope only when the
   person says so; a rename of a public word then also names the files that carry the old word.
2. **Inventory.** List every name in scope, one name per row, with the file and line that
   defines it, one line on what it means, and a column "fixed by". Where a tool can list the
   names (the declaration output of a compiler, `go doc`, rustdoc JSON, the project's own schema
   command, a search for environment reads), that list is the base and the agents add the
   meaning. Otherwise two agents get the same brief and work without seeing each other.
3. **Fixed names.** The column "fixed by" names what holds a name in place: a standard, a wire
   format, stored data, a generator, a public API with users. A fixed or generated name stays in
   the inventory and is not researched.
4. **Compare the inventories.** A script matches the rows by the file and line of the
   definition. Where both have the row, it is taken. A row only one has is checked in the code.
   The inventories are saved beside the reports.
5. **Look inside the project first.** A script lists, from the inventory, every word that means
   more than one thing and every thing that has more than one word. This needs no other project
   and is its own part of the list. For a small project it is the main result.
6. **Cut the inventory into areas, and give each concept one comparison list.** One area per
   kind of reader. A word that occurs in several areas gets one owning area before the research
   starts, and the other areas hand it over.
7. **Fix the comparison lists.** The coordinator proposes each list by the rules below, and the
   person approves the lists and the number of agents before the research.
8. **Research, one agent per area.** Each looks up how the projects of its lists name the same
   concept, with a fetched source per name.
9. **Check the reports.** Someone other than the agent looks up every cited name of a rename and
   of a conflict in its source: that the name is there, and that it names the same thing, with
   the same kind of value and the same unit. Of the other rows, one in ten is checked, picked at
   random. One failure sends the area back. A source that cannot be fetched gives its project no
   vote. A script checks that every name of the inventory stands in exactly one row of a report,
   or in a list of names left out, each with its reason.
10. **Merge.** A script reads the tables of the reports. The decision rule is then applied to
    the whole table at once, not per area, so the same count gives the same result everywhere.
    Two rows that decide one concept differently become one row with the result "undecided".
    Every count in the list comes from the script. Each source number carries its area, since
    every report numbers from 1.
11. **The person decides.** Rows that depend on each other are decided as one group, in the
    order in which one frees a word for the next. An answer is yes, no, or another word. After
    each group the script checks the accepted names again for a word with two meanings, the
    person's own words included.
12. **Rename.** One group per change, in the order of step 11, under the project's own rules for
    a change (in adx: the code with its tests, the guides, the cheat sheets, the examples and
    the build, in one change). Each row of a rename says what breaks and for whom. Where the
    project has users, the old name stays as an alias for a stated time, with a note in the
    changelog; stored data and wire formats get a migration. The old word is searched in every
    file: docs, tests, examples, translations, messages, file names. The checks run after each
    group.
13. **The rule comes last.** It is written from the patterns the research and the renaming show,
    on one short page, before the working files are deleted. Each line of the rule names the
    decisions it comes from. It is then tried on a second project: the rule holds when it gives
    the answer the person gives there for a stated share of the names.
14. **Keep the names right.** Once the names are accepted, a machine checks them on every change,
    so they are not lost as the project goes on. The section "How the names stay right" says how.

## The decision rule

- **A concept.** Each row first says in one sentence what the name means in the project, checked
  against the code and written before the search. The question is "how do the projects name
  this thing", never "what would be a nicer name".
- **A vote.** A project has one vote for a concept when it has a name for the thing the sentence
  describes. A project that has the thing but no name for it has no vote. A name without a
  fetched source has no vote. A project that has two words for the thing votes for neither.
- **Projects that depend on each other count once.** Where one project wraps, implements or
  mirrors another, the group has one vote, that of the project the others build on. The groups
  are named with the comparison list. In the run on adx: Node with execa and zx, JSON-RPC with
  MCP, jest with vitest, click with typer.
- **The same word.** Two names are the same word when they are equal without case, separators
  and a plural ending. A common short form and its long form are one word (`bool` and `boolean`,
  `ctx` and `context`). A name with another part, such as `maxRedirects` against `redirects`, is
  another word. The winning word is written in the casing of the project's own language; when
  two spellings tie, the spelling of that language wins.
- **A word wins** when it has at least three votes and more than half of all votes, and stands
  as a name in a project that voted. A shared stem or ending (`...Error`, "invalid") is a
  pattern: it goes into the note and into the rule of step 13, and it never renames a row.
- **The results.** Each row has exactly one:

  | Result | When |
  | :-- | :-- |
  | rename | Another word wins, and it is free in the project |
  | conflict | Another word wins, but the project uses it for another thing |
  | confirmed | The project's own word wins |
  | undecided | Projects have the concept, but no word wins; or a word wins and means something else there. The name stays unless the person says otherwise |
  | no comparison | No project has the concept |
  | follows | The row is decided with another row, which its note names |

  A proposed name stands only in a rename, a conflict and a row that follows one. An undecided
  row may name a candidate.
- **A conflict has a scope.** The winning word is taken when it means another thing on the same
  object, in the same package, among the globals of the platform, or in a direct dependency. The
  other way round counts too: when most projects use the project's own word for another thing,
  the note says so. A word the project already uses for the same thing is no conflict: taking it
  lowers the number of words. In adx, `schema` is the command that prints a schema, so `shapes`
  to `schemas` is a rename (the person, 2026-12-07).
- **Same language first.** Projects of the project's own language and ecosystem are compared
  first, the others only where those lack the concept. Names that are not English are out of
  scope.
- **The research agents get no proposals**, and the brief says nothing about what the person
  likes or dislikes. An agent handed a proposed name tends to confirm it.

## The comparison lists

- A list holds projects of the same kind as the thing compared, each well known in its field.
- A list has at least five projects that can vote. With fewer, most rows end undecided.
- Where a second common word exists, the list holds a project known for it. For a test double
  that means a library that says "fake" beside those that say "mock".
- Each project stands with a released version, and each source address carries a tag or a
  commit, so the check can be repeated. A name that is deprecated or not yet released has no vote.
- The groups of projects that depend on each other are named with the list.
- An agent may ask for a project to be added and may not add one. The person approves the lists.
- A project with no well-known peers, such as an internal business app, gets no comparison
  list. Its list comes from step 5 alone.

The lists used for adx, without versions and without groups:

| Concepts | Projects |
| :-- | :-- |
| Commands and what an author declares | commander, yargs, oclif, citty, clipanion, cobra, clap, click, typer, Zod, the MCP specification and its TypeScript SDK, OpenAPI, Terraform, JSON Schema |
| Files and folders | Node.js `fs`, Deno, Bun, the Web File System API, find-up, cosmiconfig, env-paths, the XDG base directory spec |
| Remotes | the Fetch standard, undici, ky, axios, got |
| Programs | Node.js `child_process`, execa, zx, `Deno.Command`, Python `subprocess` |
| Stored data and its format versions | Zod, Prisma migrations, Dexie, Redux Persist |
| Test kit | msw, nock, undici MockAgent, vitest, jest, supertest, Playwright |
| Options and built-in commands | git, gh, kubectl, npm, docker, terraform, the AWS CLI, cargo, clig.dev |
| Errors, codes and answers | JSON-RPC 2.0, the MCP specification, RFC 9457, Zod issues, GraphQL errors, JSON:API errors, Node.js error codes, the Stripe error object, `google.rpc.Status` |
| Pages of a list | the GitHub REST API, Stripe, JSON:API, Relay connections |
| Exit codes and variables | POSIX, BSD sysexits, the own variables of npm, git and docker |

## Candidates for the naming rule

Lines the person set before the rule is written. Each goes into the rule of step 13.

- **A type stands in the singular; what is made from it is singular for one and plural for
  several** (the person, 2026-12-07):

  ```ts
  interface Command { … }            // the type: singular
  const command: Command = …         // one: singular
  const commands: Command[] = […]    // several: plural
  ```

  adx has types in the plural today: `Commands` (the command table), `Values` (the sources of
  the fields), `Files` (the writes of a plan), `Changes` (what a replace changes), `Kinds` (the
  three makers) and `Samples` (what a test run takes), and inside `Shapes` (the table of named
  schemas). Open: a type that is itself a collection either names the collection, such as
  `CommandTable`, or stays in the plural, as `Headers` does in the browser.
- **One word per thing.** Where two words mean one thing, such as `shape` and `schema`, `folder`
  and `dir`, `answer` and `output`, one of them goes. This lowers the number of names; a plural
  beside its singular does not count as a second name.

## How the names stay right

A name that was accepted once must not drift as the project goes on. A machine checks it on
every change; nobody has to remember the rule. Three checks, the strongest first:

1. **A glossary that only the person adds to.** The accepted list becomes a file of record: every
   public name, what it means, and the words that were retired. A check lists the surface of the
   project by machine and compares it with that file. A name that is not in the file fails the
   check, so a new name always passes the person once. This is an allow-list: a case nobody
   listed is refused. For a TypeScript package, API Extractor writes such a report of the public
   signatures into a file tracked by Git, and its production build fails when the signatures
   changed and the report was not updated (source: api-extractor.com, "The API report"). A
   command-line tool can compare the output of its own schema command the same way.
2. **The retired words stay out.** The old name of every rename goes on a list of words that may
   not come back. ESLint's rule `id-denylist` "disallows specified identifiers in assignments and
   `function` definitions" (source: eslint.org, rule `id-denylist`). This list only narrows; it
   never replaces the glossary of check 1.
3. **The form of a name.** The rule `naming-convention` of typescript-eslint takes a selector
   (such as `interface`, `typeAlias`, `class`, `variable`), a format, and a custom regular
   expression per selector (source: typescript-eslint.io, rule `naming-convention`). It can hold
   the casing of each kind of name and refuse a type name that ends like a plural. Its limit: a
   regular expression cannot tell a plural from a word that ends in "s", such as `Status` or
   `Address`, so the exceptions stand in a list the person approves. Whether a value that holds
   several things has a plural name needs the type of the value; no ready rule for that was
   found, so it needs a rule or a test of its own.

What no machine checks: whether a word is the common one, and whether it means the right thing.
That is decided once, by the person, when the name enters the glossary.

adx has none of the three today. Its checks are Prettier, the type checker and the tests under
`tests/`; it has no linter. Check 1 fits adx as one more test in `tests/api/`, beside the test
that compares `dist/` with the build.

## The brief of the inventory

Sent to two agents, word for word the same. The parts in braces change per project, and so do
the numbered tables: they follow the kinds of names the person confirmed in step 1.

```text
You work in {repository}, {one line on what the project is}. Read {the project's own notes for
agents, if it has any} first. Change nothing and write no files; return your result as Markdown
in your final message.

Goal: one factual inventory of everything {who writes against the project}, or {who uses what is
built with it}, must know by name. It is the base for later review questions. Do NOT answer those
questions yet and do not judge; only list.

List, each as its own Markdown table with columns
`Name | Kind | Defined at (file:line) | What it is (one short line) | Fixed by`, one name per row:
{one numbered line per kind of name in scope, such as:
 every export of each entry of the package, values and types marked in Kind;
 every option, flag and built-in command, and every option a declaration takes;
 every code the project owns, and its classes of codes;
 every name the project reserves or refuses, the words of its output, the labels of its text;
 every environment variable the project reads.}

"Fixed by" names what holds the name in place (a standard, a wire format, stored data, a
generator, a public API with users), or stays empty.

End with a short list of anything you could not place. Do not count the rows. Cite file:line for
each row; check each against the code, not only the docs. Keep descriptions to one line.
```

## The brief of the research

One agent per area. The common part is the same for all; the area and its lists change.

```text
You work in {repository}, {one line on what the project is}. Read {the project's own notes for
agents, if it has any} first. Change nothing and write no files; return your result as Markdown
in your final message.

Task: for every name of your slice, find out how a FIXED list of well-known projects names the
same CONCEPT. You do not invent names and you do not rename for its own sake. The person decides
later; you deliver evidence.

Inputs: the inventory of the surface, with file:line and a one-line meaning per name: {paths}.
The docs and the code say what each name means; read them where the one-liner is not enough.

YOUR SLICE: {the names of this area, listed}. Not yours (other agents do them): {the other
areas}. A name of your slice that is also a word of another area: fill the column "Touches".

METHOD, in this order:
1. One row per name, with one sentence on what it means or does, in plain words, checked against
   the code. Write the sentence before you search.
2. Comparison lists, fixed before you search: {per concept or family of concepts, the projects
   with their versions, and the groups that count as one vote}. Do not add a project; ask for
   one in your report instead. For each concept, look up how each project of its list names it,
   in the version given. Write "none" where a project has no such thing, and "no name" where it
   has the thing without a name. Where a project has two ways to write its API, read {which}.
3. Every name you report needs a source you fetched in this session: a docs page or a source
   file, at a tag or a commit. Number the sources and list the addresses at the end. A name
   without a fetched source is marked "(unverified)" and has no vote.
4. For each row, state the votes: which projects vote, for which word, with the kind of value
   and the unit where the name is a setting. Do not decide a result; the coordinator applies the
   rule to all areas at once.

OUTPUT: one Markdown table with these columns:
`Name today | Kind | What it means or does | How the projects name it (project: name [source
no.]) | Votes (word: count of all) | Touches (other area) | Note`.
Keep each cell short. After the table: the numbered source list; then a short list "patterns"
(at most 8 lines) of regularities in how the projects name things; then anything you could not
check. Do not count rows. Plain language; readers are developers.
```

## The merge

The reports come back as Markdown tables. A script reads them; a cell may hold an escaped pipe,
so the split is on a pipe with no backslash before it. A row with another number of cells stops
the script, and a row of dashes and colons is the separator, in any spelling.

```python
import re

split = lambda line: [c.strip() for c in re.split(r'(?<!\\)\|', line.strip())[1:-1]]
is_rule = lambda cells: all(re.fullmatch(r':?-+:?', c) for c in cells)
rows = []
for file, area in reports:
    in_table = False
    for line in open(file, encoding='utf-8'):
        if line.startswith('| Name today'):
            in_table = True
        elif in_table and line.startswith('|'):
            cells = split(line)
            if is_rule(cells):
                continue
            assert len(cells) == COLUMNS, (file, line[:80])
            rows.append(dict(zip(NAMES, cells), area=area))
        else:
            in_table = False
```

The list is then written in these parts:

1. The decisions that span more than one row, written by hand: one row per decision, with what
   the research found and what follows from a yes.
2. The renames, per area, with the names of the projects.
3. The conflicts.
4. The undecided rows that name a candidate.
5. The rows that follow another row.
6. The confirmed names.
7. The undecided rows without a candidate.
8. The names with no comparison.

Every table ends with an empty column `OK?`. The reports go into a second file, unchanged, so
every claim keeps its source. Paths of the local machine are removed before the commit.

## What this run did differently

The run on adx was the first, and the review came after it. Where it fell short of the steps:

- **No scope step and no column "fixed by".** Every name was treated as free to change. Words
  every caller of an adx tool parses, such as `result`, `issues` and `does`, carry no note on
  who breaks.
- **No mechanical base.** Both inventories came from agents. They were compared only for the
  exports and the codes (37 values, 11 exports of the test kit, 30 codes); options, words of the
  output, labels and variables were not matched. The inventories were not saved in the
  repository.
- **No check that every name reached the list.** The inventories had about 425 and 441 rows, the
  research 243, and some rows name several things. The third entry of the package, `./node`,
  has no row; the guide calls it internal.
- **No step inside the project.** Words with several meanings (`run` in five places, `dir` in
  three, "kind" for four things) stand only in notes.
- **The lists were not approved by the person**, held no versions and named no groups. The list
  for the test kit held mocking libraries only. Two agents read different versions of Terraform.
- **The research brief told the agents that the person finds the names unusual**, and it let
  each agent decide the result for its own area.
- **The first list applied the rule unevenly.** "The word most projects use wins" had no
  threshold. A tie was a rename in one area and a keep in another, one project was enough for a
  rename, and a shared stem counted as a word. 22 rows did not follow the rule. The second
  version of the list applies the rule of this file to every row: of 29 renames, 11 remain,
  and one conflict became a rename.
- **13 cited names were checked**, picked by hand: among them `description` in commander,
  `suggestions` in oclif, `nextCursor` in MCP, `timedOut` in execa, `maxRedirects` in axios and
  got, `--clobber` in gh and `hint:` in git. All 13 were there; whether each names the same
  thing was not checked. The other sources were not checked.
- **The votes were counted again only for the renames and the conflicts.** For the other rows
  the count is the one the report states.

## What the numbers were for adx

- Inventory: about 425 and 441 rows from the two agents.
- Research: 243 rows, with 235 numbered sources at 224 different addresses.
- First list: 29 renames, 8 conflicts, 148 keep, 58 with no comparison.
- Second list, by the rule of this file: 12 renames, 3 conflicts, 30 confirmed, 128 undecided
  (18 of them with a candidate), 61 with no comparison, 9 that follow another row.

## What went wrong, and what a skill should do about it

- **A subagent wrote no file**, since its brief said so. Each report came back as the text of a
  message and was saved by the coordinator. A skill decides who writes the files.
- **Three agents miscounted their own rows.** Counts come from a script only.
- **The two inventories cut the tables differently.** Their core was the same, and each had rows
  the other lacked. Two agents give a fuller list than one; rows are matched by file and line.
- **Most names stay.** For a quarter of the names no project has the same concept, and for half
  no word wins. Words the person dislikes sit among them; the list says so, and the person's
  word decides.
- **Areas contradict each other** where one word crosses them, such as a word that is an
  argument in one area and a word of the output in another. One owning area per word, and the
  rule applied to the whole table, prevent it.
- **The order with other reviews.** A review that merges or drops parts of the API may remove a
  name the research just judged. The person chose to research first and reduce after; the list
  marks the names such a review may still touch.

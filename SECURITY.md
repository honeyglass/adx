# Security

Six documented supply chain attacks on GitHub Actions between 2024 and 2026 follow one
pattern. Something the workflow depends on is replaced, and the workflow hands it a
token. These are the rules this repository follows, and each one also stands as a
comment at the line where it acts: in a workflow, in `pnpm-workspace.yaml` or in
`.github/dependabot.yml`.
The settings of the organization honeyglass act on GitHub, not in a file of this repository:
the two rulesets, the workflow token's default, the pinning by commit id and pull requests by
GitHub Actions. The program `organization` of
[honeyglass/actions](https://github.com/honeyglass/actions/tree/main/organization) writes them,
and its README lists them with the steps only the person does in the browser.

Serkan Sipahi collected these rules over 2026, from January to November, and built the supply
check below from them.

> [!IMPORTANT]
> **Every CI run starts with the supply check of
> [honeyglass/actions](https://github.com/honeyglass/actions/tree/main/supply-check).**
> It runs before any dependency is installed, pinned to a full commit id like every other
> action. It is an allow list: a dependency passes only as a registry version, an `npm:` alias,
> a link to a directory this repository tracks, or a pinned commit of a git source that the check
> lists for this repository, under the package name the list binds it to. A pnpm setting passes
> only as the template sets it, and a pnpmfile, a `.npmrc` key or a tracked path in a
> `node_modules` directory never passes.
> After the install it runs a second time and fails the job on a symlink that leads out of the
> checkout.

- **Everything taken from elsewhere is pinned to a full commit id, never to a tag, and
  never copied.** An action is named as `uses: <owner>/<repo>@<sha>`, a package from a
  git repository as `github:<owner>/<repo>#<sha>`. A tag can be moved to another commit
  by anyone who gains write access to the repository, and every workflow that names that
  tag then runs their code on its next run. That is how `tj-actions/changed-files` was
  compromised in March 2025. A commit id addresses the content and cannot be moved, and
  unlike a copy it shows where the code comes from.
  The organization honeyglass has GitHub enforce this with `sha_pinning_required`: an action
  from another repository that a workflow names runs only when a full commit id names it.
  A reusable workflow is not covered and can still be named by a tag, so its pin stays the
  author's rule.
- **`permissions: contents: read` stands at the top of every workflow.** A token that
  cannot write cannot push, tag or publish a release.
  The organization's default for the token is read as well, and no repository can choose
  write instead, so a workflow that lacks the line still gets a token that cannot write.
- **No workflow token opens or approves a pull request.** The organization honeyglass does not
  let GitHub Actions create or approve pull requests, not even for a workflow that asks for
  `pull-requests: write`. No workflow here needs either, so both stay closed: code that runs in
  a job cannot put a change up for merge, or approve one, in the name of GitHub Actions.
  A workflow that must open a pull request uses a GitHub App of its own, installed on that
  repository alone, whose key is shared with that repository only. A stolen key then opens
  no pull request anywhere else.
- **`pull_request`, never `pull_request_target`.** The second one runs in the context
  of the target repository, with a writable token and the secrets in reach, while it
  checks out the fork's code. That is the pattern known as Pwn Request.
- **`actions/checkout` runs with `persist-credentials: false`.** Otherwise the job's
  token stays in `.git/config`, and every later step, including anything a dependency
  runs, can read it and use it.
- **No secrets.** No job gets a secret but the merge app's key below; any other exception stands
  in this repository's README.
  CI needs no Claude token, since it makes no model call: `CLAUDE_CODE_OAUTH_TOKEN` and
  `ANTHROPIC_API_KEY` stay out of GitHub, as each is valid for a year or more.
- **Only the person changes a default branch or a tag.** Two rulesets of the organization
  honeyglass cover every repository, a new one included: `main: only the person` refuses a push,
  a force push and a deletion on the default branch, and `tags: only the person` refuses
  creating, moving and deleting a tag. Only an organization admin bypasses them; the GitHub App
  honeyglass-dependabot-auto-merge bypasses the first one through a pull request only, in the
  repositories the person installed it on. Otherwise a stolen token with write access, or a
  workflow whose token can write, could put code on the default branch or move a tag to other
  code, and every workflow that pins it would run that code.
- **Dependabot moves the pins forward weekly, within their major version.** A pin nobody
  updates rots, and a rotten pin is an action that no longer gets its fixes. `ignore` in
  `.github/dependabot.yml` keeps the version updates of actions and packages from proposing a
  major version, because only minor and patch versions merge and the person raises a major
  version by hand when it is needed. A security update comes only for an npm package and is
  not held to this: GitHub raises no alert for an action pinned by commit id.
- **Dependabot answers an alert with a pull request at once.** With Dependabot alerts and
  security updates, two settings the person turns on for each repository on GitHub, Dependabot
  opens a pull request as soon as GitHub reports a known vulnerability in an npm package of
  `pnpm-lock.yaml` and a fixed version exists, outside the weekly schedule and without the
  three days a version update waits, so the fix does not wait for the week. CI's frozen
  install still refuses a version younger than three days, so a fix that young fails CI until
  it is three days old and CI runs again. Its commit names no update type, so
  `dependabot-auto-merge.yml` leaves it to the person.
- **Dependabot's minor and patch updates merge without the person, and nothing else does.**
  `dependabot-auto-merge.yml` runs two jobs, and only the second gets a secret: the key of the
  GitHub App honeyglass-dependabot-auto-merge, a Dependabot secret that only a workflow
  Dependabot starts can read. The job `check` runs the check's npm code with the job's read-only
  token and no secret. It lets a pull request through only when Dependabot opened it and pushed
  its one verified commit, the commit changes nothing but `package.json` and `pnpm-lock.yaml`,
  every update moves a minor or patch version, and every check the default branch requires
  passed, the supply check among them. A major version and an update of a GitHub Action wait for
  the person. The job `merge` runs on a machine of its own, where no npm code ran, and merges
  with `gh` alone the head commit `check` judged. The ruleset `main: only the person` lets the
  app change the default branch through a pull request only.
  The key stays safe this way: neither job checks out or runs code of the pull request, and the
  app's token `merge` makes can write only this repository's contents and pull requests, after
  the checks passed, and is revoked when the job ends.
- **The package manager is pinned by hash.** `packageManager` in `package.json` names
  pnpm with the sha512 of its tarball, and Corepack, which ships with Node, refuses a
  download whose hash differs. No action installs pnpm: the one that would reads the
  version and drops the hash. The hash was checked against the integrity record the
  registry keeps for that version.
- **Dependencies install frozen and three days late.** `pnpm install --frozen-lockfile`
  refuses when the lockfile and `package.json` disagree, and every package in the
  lockfile carries its integrity hash. `minimumReleaseAge` in `pnpm-workspace.yaml`
  keeps pnpm from resolving a version younger than three days, and Dependabot waits the
  same three days before it opens a pull request for a version update, because a
  compromised release is usually found and pulled within hours. `blockExoticSubdeps` lets
  only a dependency named in `package.json` come from a git repository or a tarball URL,
  and `trustPolicy: no-downgrade` fails the install when a version carries weaker proof of
  its origin than the versions before it, which is what a stolen npm token looks like.
  The three days hold only for versions from the npm registry: a `github:` dependency
  and an action are held by their commit id alone.
- **No dependency runs an install script, and no pnpmfile loads.** pnpm blocks the
  lifecycle scripts of dependencies, the allow list `allowBuilds` in `pnpm-workspace.yaml`
  stays empty, and `strictDepBuilds` turns a script that would have been skipped into an
  install that fails. `ignorePnpmfile: true` keeps pnpm from loading a `.pnpmfile.cjs`,
  whose code would run at every install, and the supply check refuses a
  `pnpm-workspace.yaml` without it. The exceptions stand in this repository's README.

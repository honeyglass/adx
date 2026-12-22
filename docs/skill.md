---
description: "Install the skill that leads your coding agent through building a tool with adx, one step at a time, each step on the page that teaches it."
---

# The adx skill

adx ships a skill for your coding agent, such as Claude Code. When you ask the agent to build a tool with adx, the skill leads it from the first command to a tested tool: a command that reads, a refusal with a hint, a command that writes with its dry run, the tests, the tool's own agent skill, and a hand-over to you. At each step the skill names the page of these docs that teaches it, and the agent reads that page in your project, in `node_modules/@honeyglass/adx/docs/`. Those are the pages of the adx commit your project pins, so the agent needs no network to read them, and it reads the API you installed, not a newer one.

The skill holds no API of its own: the pages do. It stops and asks you where only you can decide, such as before it replaces data you already have.

## Install

The skill comes with adx, so once adx is installed as the [quickstart](quickstart.md) shows, copy it into your project:

```sh
$ mkdir -p .claude/skills
$ cp -R node_modules/@honeyglass/adx/.claude/skills/adx .claude/skills/
```

For Claude Code, the skill then lies in `.claude/skills/adx/` of your project. When you move adx to another commit, run the same lines again, so the skill and the pages it names come from one commit. A skill from another commit can name a page your adx lacks; the agent then stops and tells you.

## The skill and your tool's own skill

Two skills meet here. The adx skill is for the agent that builds your tool. Your tool's own agent skill is for the agents that later use your tool: when to use it, the flow of a task, and when to stop and ask the person. That one belongs to your tool, and adx does not write it: a step near the end of the adx skill leads your agent to draft it, and you read it before it is used. [The tool explains itself](schema.md) shows how a tool names its skill, and what adx checks of the skill file.

## The rules

The 16 Agent DX rules, and how to check any command-line tool against them, are in [honeyglass/skills](https://github.com/honeyglass/skills/blob/main/adx/cli/references/rules.md).

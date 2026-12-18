/**
 * The tool: its commands put together, and main(), which runs one call.
 *
 * Tool, ToolSpec, ResolvedSpec, tool: the tool, what tool() takes, what a call reads of it,
 * and tool().
 * specOf: the spec of a tool that tool() made, for the test kit, which gets only the tool.
 *
 * Nothing is checked when tool() is called: a tool is built when its file loads, and a check
 * belongs in main() or the call. tool() only gives each command the words that call it, the
 * way the tool answers a call of it, so invoke answers as the tool prints, the sources of its
 * fields, the roots of the tool, whose options every command takes, and the send of `apply`. A schema is kept as
 * given: `schema` reads it, and an INVALID_INPUT issue finds it by its value.
 *
 * @example export const hello = tool({ name: 'hello', version: '0.1.0', description: 'greets', commands: { greet } });
 */
import { placeAll } from '#command';
import type { After, Commands, Empty, Obj, Table } from '#command';
import type { Program, Remote, Root, Step, Stored } from '#core';
import { rootOptions } from '#files';
import { act } from '#remote';
import type { Schemas } from '#schemas';
import { sources } from '#values';
import { inScratch } from './scene.ts';
import { main } from './tool.main.ts';
import { called } from './through.ts';

/** A brand on the type level only, which no value has. */
declare const rootsOf: unique symbol;

/** `RootName` names the tool's roots, so the seed of the test kit takes only those. */
export interface Tool<RootName extends string = string> {
  /**
   * Runs one call. It is the outermost function: a refusal that reaches it is answered by its
   * action, and any other error once, here, as a bug with exit code 2. It never rejects.
   */
  main(): Promise<void>;
  readonly [rootsOf]?: RootName;
}

type Maybe<Value> = Value | Promise<Value>;

export interface ToolSpec<GlobalInput extends Obj, RootName extends string = string> {
  name: string;
  version: string;
  description: string;
  /**
   * The name of the agent skill, which lies where Claude Code looks for it:
   * `~/.claude/skills/<name>/SKILL.md`, put there by the tool's own install. The tool never opens
   * the file; the start answer and `schema` show the name, and the test kit checks that it is a
   * skill.
   */
  skill?: string;
  roots?: (Root & { readonly name: RootName })[];
  remotes?: Remote[];
  /** Every program the tool runs; adx runs no other, and `schema` lists them. */
  programs?: Program[];
  /** Every kind of data the tool keeps, so `schema` shows its version and the test kit checks it. */
  stored?: Stored<any, any>[];
  /** Every command of the tool; the global input they were made for is the tool's. */
  commands: Commands<GlobalInput>;
  /**
   * Schemas a caller writes and no command takes whole, each under the word that names it.
   * `schema` lists the names, `schema <name>` prints one, and an `INVALID_INPUT` issue inside one
   * names that call.
   */
  schemas?: Schemas;
  /** Steps `after` a command or a code, for the steps that cross directories. */
  next?: After<NoInfer<GlobalInput>>[];
  /** The first steps of the start answer (the tool called alone). */
  start?: () => Maybe<Step[]>;
}

/** What one call reads of a tool. */
export type ResolvedSpec = {
  readonly name: string;
  readonly version: string;
  readonly description: string;
  readonly skill: string | undefined;
  readonly commands: Table;
  readonly roots: readonly Root[];
  readonly remotes: readonly Remote[];
  readonly programs: readonly Program[];
  readonly stored: readonly Stored<unknown, never>[];
  readonly schemas: Schemas;
  readonly next: readonly object[];
  readonly start: (() => Maybe<readonly Step[]>) | undefined;
};

/** A tool knows its spec; the table lets run() of the test kit find it from the tool alone. */
const specs = new WeakMap<object, ResolvedSpec>();

export function tool<GlobalInput extends Obj = Empty, RootName extends string = never>(
  spec: ToolSpec<GlobalInput, RootName>,
): Tool<RootName> {
  const resolved: ResolvedSpec = {
    name: spec.name,
    version: spec.version,
    description: spec.description,
    skill: spec.skill,
    commands: spec.commands,
    roots: spec.roots ?? [],
    remotes: spec.remotes ?? [],
    programs: spec.programs ?? [],
    stored: spec.stored ?? [],
    schemas: spec.schemas ?? {},
    next: spec.next ?? [],
    start: spec.start,
  };
  const roots = rootOptions(resolved.roots);
  placeAll(resolved.commands, {
    name: resolved.name,
    // An allow-list: invoke reads its variables, seed and mocks, and nothing else a value beside
    // them holds, such as the working directory or the programs run() takes.
    through: ({ runner, input, samples: { env, seed, mocks } }) =>
      inScratch(resolved, { env, seed, mocks }, around =>
        called(resolved, { runner, input }, around),
      ),
    sources,
    roots,
    act,
  });
  const made = { main: () => main(resolved) };
  specs.set(made, resolved);
  return made;
}

export const specOf = (made: object) => specs.get(made);

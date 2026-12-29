import { placeAll } from '#command';
import type { After, Commands, Empty, Table } from '#command';
import type { AnyGlobal, Maybe, Program, Remote, Root, Step, Stored } from '#core';
import { rootOptions } from '#files';
import { act } from '#remote';
import type { Schemas } from '#schemas';
import { sources } from '#values';
import { inScratch } from './scene.ts';
import { main } from './tool.main.ts';
import { called } from './through.ts';

declare const rootsOf: unique symbol;

export interface Tool<RootName extends string = string> {
  main(): Promise<void>;
  readonly [rootsOf]?: RootName;
}

export interface ToolSpec<GlobalInput extends AnyGlobal, RootName extends string = string> {
  name: string;
  version: string;
  description: string;
  skill?: string;
  roots?: (Root & { readonly name: RootName })[];
  remotes?: Remote[];
  programs?: Program[];
  stored?: Stored<unknown, unknown>[];
  commands: Commands<GlobalInput>;
  schemas?: Schemas;
  next?: After<NoInfer<GlobalInput>>[];
  start?: () => Maybe<Step[]>;
}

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

const specs = new WeakMap<object, ResolvedSpec>();

export function tool<GlobalInput extends AnyGlobal = Empty, RootName extends string = never>(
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
    through: ({ runner, input, samples: { env, seed, mocks }, write }) =>
      inScratch(resolved, { env, seed, mocks }, around =>
        called(resolved, { runner, input }, around, write),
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

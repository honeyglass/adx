import type { InsideKeys, Mock, Program, Remote } from '#core';
import { isProgram, standing } from '#program';
import type { Exit, Leaves } from '#program';
import { routed } from '#remote';
import type { Json, Reply } from '#remote';

export function mock(
  remote: Remote<false>,
  routes: Record<string, Json | Reply>,
): { readonly remote: Remote };
export function mock(
  remote: Remote<true>,
  routes: Record<string, string | Uint8Array | Reply>,
): { readonly remote: Remote };
export function mock<const Entries extends Leaves>(
  program: Program,
  leaves: (Entries & InsideKeys<Entries>) | Exit | 'missing' | 'timeout',
): { readonly program: Program };
export function mock(of: Remote | Program, stands: unknown): Mock {
  return isProgram(of) ? standing(of, stands) : routed(of, stands);
}

import type { Around, Ran } from '#core';
import type { ResolvedSpec } from './tool.ts';
export declare function call(spec: ResolvedSpec, around: Around): Promise<Ran>;
export declare function lostAnswer(spec: ResolvedSpec, around: Around, error: unknown): Ran;

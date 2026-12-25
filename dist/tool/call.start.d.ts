import type { Answered } from '#command';
import type { Moved } from '#files';
import type { ResolvedSpec } from './tool.ts';
export declare function started(spec: ResolvedSpec, directories: readonly Moved[]): Promise<Answered>;

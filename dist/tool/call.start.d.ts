import type { Answered } from '#command';
import type { Moved } from '#files';
import type { ResolvedSpec } from './tool.ts';
/**
 * @param spec - what the call reads of the tool
 * @param directories - each root the call moved, which the steps carry
 */
export declare function started(spec: ResolvedSpec, directories: readonly Moved[]): Promise<Answered>;

import type { Runner } from '#command';
import type { Detail } from '#list';
import type { ResolvedSpec } from './tool.ts';
/**
 * @param spec - what the call reads of the tool
 * @param list - the list command
 * @returns each command of the tool with a field whose source is detailOf(list)
 */
export declare function detailsOf(spec: ResolvedSpec, list: Runner): (Detail & {
    target: Runner;
})[];

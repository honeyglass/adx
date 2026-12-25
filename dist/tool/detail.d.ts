import type { Runner } from '#command';
import type { Detail } from '#list';
import type { ResolvedSpec } from './tool.ts';
export declare function detailsOf(spec: ResolvedSpec, list: Runner): (Detail & {
    target: Runner;
})[];

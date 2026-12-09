import type { Issue, Network } from '#core';
import type { ResolvedSpec } from './tool.ts';
/**
 * @param spec - what the call reads of the tool
 * @param network - the parser of the call, which reads each URL as its requests would
 */
export declare function setupIssues(spec: ResolvedSpec, network: Network): Issue[];

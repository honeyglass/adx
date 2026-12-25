import { Issue } from '#core';
import type { Disk, Network } from '#core';
import type { ResolvedSpec } from './tool.ts';
export declare function setupIssues(spec: ResolvedSpec, network: Network, disk: Disk): Issue[];

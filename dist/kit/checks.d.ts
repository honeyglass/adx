import type { Tool } from '#tool';
import type { Cleanup } from './caller.ts';
import type { Outcome } from './rules.ts';
import type { Samples } from './run.ts';
export type Check = {
    name: string;
    outcome: () => Promise<Outcome>;
};
export declare function checksOf(t: Cleanup, target: Tool | readonly string[], samples: Samples): Promise<Check[]>;

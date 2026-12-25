import type { Known, Sourced } from '#core';
export declare function accepts(command: Sourced, carried: Known, beside: Known, listed: string | undefined): Promise<Record<string, unknown>>;

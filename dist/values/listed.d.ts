import type { Known, Listed, Sourced } from '#core';
export declare function listed(command: Sourced, field: string, called: Known): Promise<Listed>;

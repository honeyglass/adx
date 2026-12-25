import type { Stored } from '#core';
export declare function storedFindings(directory: string, kinds: readonly Stored<unknown, never>[]): Promise<string[]>;

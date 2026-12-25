import type { LineStep } from '#command';
import type { Answer } from '#core';
export declare function textOf(answer: Answer<unknown, LineStep>, shown?: (result: unknown) => string): string;
export declare function columns(rows: readonly [string, string][]): string;

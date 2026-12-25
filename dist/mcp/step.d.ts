import type { ResolvedStep } from '#core';
import type { ToolStep } from './step.schema.ts';
export declare const toolName: (words: readonly string[]) => string;
export declare function toolStep(step: ResolvedStep): ToolStep | undefined;

import type { Answered } from '#command';
import type { Issue, Token } from '#core';
import type { ResolvedSpec } from './tool.ts';
export declare function namesVersion(tokens: readonly Token[]): boolean;
export declare const versionAnswer: (spec: ResolvedSpec) => Answered;
export declare function besideVersion(tool: string, tokens: readonly Token[], roots: readonly string[]): Issue[];

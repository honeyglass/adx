import type { Issue } from '#core';
import type { Caller, Cleanup } from './caller.ts';
import type { Samples } from './run.ts';
export declare function programCaller(t: Cleanup, words: readonly string[], samples: Samples): Promise<Caller>;
export declare function kitVariableIssues(env: Readonly<Record<string, string>>, more?: readonly string[]): Issue<string>[];

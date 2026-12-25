import type { TestContext } from '#node';
import type { Tool } from '#tool';
import type { Samples } from './run.ts';
export declare function conformance<RootName extends string>(t: TestContext, target: Tool<RootName> | readonly string[], samples?: Samples<NoInfer<RootName>>): Promise<void>;

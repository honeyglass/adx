import type { Program, Ran, Samples } from '#core';
import type { Tool } from '#tool';
export type { Samples } from '#core';
export interface RunOptions<RootName extends string = string> extends Samples<RootName> {
    cwd?: string;
    stdin?: string | null;
    tty?: boolean;
    programs?: Program[];
}
export declare function run<RootName extends string>(tool: Tool<RootName>, argv: readonly string[], options?: RunOptions<NoInfer<RootName>>): Promise<Ran>;

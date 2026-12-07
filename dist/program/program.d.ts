import type { Code, Program } from '../core/index.ts';
export declare function program(name: string, declared: {
    label: string;
    paths: readonly string[];
    timeout: number;
    bytes: number;
    codes: {
        missing: Code;
        failed: Code;
        timeout: Code;
    };
}): Program;

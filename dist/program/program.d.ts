import type { Code, Program } from '../core/index.ts';
export declare function program(name: string, declared: {
    as: string;
    paths: readonly string[];
    seconds: number;
    bytes: number;
    missing: Code;
    failed: Code;
    timeout: Code;
}): Program;

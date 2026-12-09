import type { Code, Program } from '#core';
export declare function program(name: string, spec: {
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

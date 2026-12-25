import type { Issue, Known, Sourced, Step } from '#core';
export declare function listStep(command: Sourced, field: string, given: Known['given']): Step | undefined;
export declare function listStepAt(command: Sourced, issue: Issue, given: Known['given']): Step | undefined;
export declare function optionText(command: Sourced, field: string): string;

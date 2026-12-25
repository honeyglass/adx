import type { LineStep } from '#command';
import type { Incoming } from '#core';
import type { Rule } from './rules.ts';
export declare const PROBE = "adx-probe";
export declare const STORED_FILE = "adx.stored.json";
export declare const STORED_FILE_BYTES = 1048576;
export declare const FRONTMATTER_BYTES = 4096;
export declare const REPORT_NAME = 20;
export declare const REPORT_GAP = 2;
export declare const REPORT_STATUS = 13;
export declare const VALUED_OPTIONS: string[];
export declare const ENV_PAIR: RegExp;
export declare const SEED_PAIR: RegExp;
export declare const CONTROL: RegExp;
export declare const ADXCHECK_STARTED: {
    name: string;
    description: string;
    skill: null;
    commands: {
        command: string;
        description: string;
    }[];
};
export declare const ADXCHECK_FIRST_STEP: LineStep;
export declare const FRONTMATTER: RegExp;
export declare const STORED_FAILURE: {
    reason: string;
    next: string;
};
export declare const UNFIT_INPUT_CODES: Set<string>;
export declare const UNKNOWN_CALL_CODES: Set<string>;
export declare const NO_ROUTE: Incoming;
export declare const KIT_VARIABLES: string[];
export declare const RULES: readonly Rule[];

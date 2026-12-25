import type { Action } from '#core';
export declare const SKILL_NAME: RegExp;
export declare const ACTIONS: readonly (readonly [Action | 'none', string])[];
export declare const LIMITS: {
    limit: string;
    most: number;
    unit: string;
    description: string;
}[];
export declare const GAP = 2;
export declare const COLUMN_GAP = 3;
export declare const CONTROL: RegExp;
export declare const VERSION_OPTION = "version";

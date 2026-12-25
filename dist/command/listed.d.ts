import type { PossibleValue } from '#core';
import type { Answered } from './answered.ts';
export declare function listedAnswer(option: string, listed: {
    values: readonly PossibleValue[];
} | {
    existing: readonly string[];
}): Answered;

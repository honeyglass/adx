import type { Step, Writer } from '#core';
export type Replace = {
    replace: false | 'always' | undefined;
    replacing: boolean;
    retry: () => Step;
};
export declare const staging: (call: Replace) => Writer;

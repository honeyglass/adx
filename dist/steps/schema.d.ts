import type { Step } from '#core';
export declare const schema: {
    /** @param name - a schema of `schemas`, or a command by its words, such as `profile set` */
    step: (name: string) => Step;
};
export declare const everySchema: Step;

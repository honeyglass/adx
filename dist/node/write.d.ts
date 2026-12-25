import type { Ran } from '#core';
export declare class Output {
    #private;
    constructor();
    answer(ran: Ran): void;
    bug(ran: Ran): void;
    stop(): void;
}
export declare const output: () => Output;

import type { Network } from '#core';
import type { Resolve } from './network.public.ts';
/** @param resolve - every address of a name, from the system or from a test */
export declare const networkWith: (resolve: Resolve) => Network;
export declare const network: Network;

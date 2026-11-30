import type { Network } from '../core/index.ts';
import type { Resolve } from './public.ts';
/** @param resolve - every address of a name, from the system or from a test */
export declare const networkWith: (resolve: Resolve) => Network;
export declare const network: Network;

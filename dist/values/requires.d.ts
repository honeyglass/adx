import type { Requirement } from '../core/index.ts';
/**
 * Returned by a source that cannot answer before other fields are known.
 * Name every field that is surely missing at this point; adx refuses with one issue per field.
 */
export declare function requires<K extends string>(...fields: [K, ...K[]]): Requirement<K>;
/** @returns the fields a requires() names, or undefined for a value it did not make */
export declare const requiresOf: (made: object) => readonly string[] | undefined;

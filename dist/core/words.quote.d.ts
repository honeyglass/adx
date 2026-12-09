/** @returns whether every character of the text shows as itself */
export declare const shows: (text: string) => boolean;
/** @returns the text as one shell word in quotes, `'...'` or `$'...'` */
export declare function quoted(given: string): string;

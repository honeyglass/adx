/** @returns ` after 0.4 seconds`, to one decimal */
export declare const secondsPart: (ms: number) => string;
/**
 * @param text - what the other side said, whole
 * @param secrets - each value that must not show, such as the token a request carried
 * @returns ` and said '...'`, with a note when the text was cut, or '' for no text
 */
export declare function saidPart(text: string, secrets: readonly string[]): string;

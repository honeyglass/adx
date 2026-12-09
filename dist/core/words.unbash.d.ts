/** A statement of a line, at its place in the line. */
export interface Statement {
    readonly pos: number;
    readonly end: number;
    /** Whether it ends in `&`, so the shell runs it without waiting for it. */
    readonly background: boolean;
    /**
     * Its command when that is a simple one; undefined for any other command, such as a pipeline, a
     * list, a compound command or a function.
     */
    readonly simpleCommand: SimpleCommand | undefined;
}
/** The words of a simple command, and how many assignments and redirects stand among them. */
export interface SimpleCommand {
    /** The words in the order of the line, the name of the program first. */
    readonly words: readonly Word[];
    readonly assignments: number;
    /** The redirects, here-documents and here-strings included. */
    readonly redirects: number;
}
/** A word of a simple command, and its parts. */
export interface Word {
    /** The word as the line writes it. */
    readonly text: string;
    /** The word as the shell passes it on. */
    readonly value: string;
    /** Its parts in the order of the line; a word with no quote and no expansion is one literal. */
    readonly parts: readonly WordPart[];
}
/** A part of a word as the line writes it, at its place in the line. */
export interface WordPart {
    /** Text outside quotes, text in single, double or ANSI-C quotes, or any other, such as a glob. */
    readonly kind: 'literal' | 'single-quoted' | 'double-quoted' | 'ansi-c-quoted' | 'other';
    readonly text: string;
    readonly pos: number;
    readonly end: number;
    /** The parts between double quotes; none for any other kind. */
    readonly parts: readonly WordPart[];
}
/**
 * @param line - the text a shell would read
 * @returns each statement of the line, and how many errors unbash met reading it
 */
export declare function parsed(line: string): {
    statements: Statement[];
    errors: number;
};

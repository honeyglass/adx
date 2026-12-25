export interface Statement {
    readonly pos: number;
    readonly end: number;
    readonly background: boolean;
    readonly simpleCommand: SimpleCommand | undefined;
}
export interface SimpleCommand {
    readonly words: readonly Word[];
    readonly assignments: number;
    readonly redirects: number;
}
export interface Word {
    readonly text: string;
    readonly value: string;
    readonly parts: readonly WordPart[];
}
export interface WordPart {
    readonly kind: 'literal' | 'single-quoted' | 'double-quoted' | 'ansi-c-quoted' | 'other';
    readonly text: string;
    readonly pos: number;
    readonly end: number;
    readonly parts: readonly WordPart[];
}
export declare function parsed(line: string): {
    statements: Statement[];
    errors: number;
};

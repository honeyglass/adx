/** @returns each entry below the directory, by its path relative to it */
export declare function snapshot(directory: string): Map<string, string>;
/** @returns each entry at the top of the working directory of the process, but `.git` */
export declare function testDirectory(): Map<string, string>;

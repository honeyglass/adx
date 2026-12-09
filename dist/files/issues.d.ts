export declare const pathOutside: import("#core").Code;
/**
 * Both stand for a path the caller names and for an entry the tool keeps. One code keeps one
 * action, so the action is that of the caller's path, and the hint names the person for the
 * tool's entry.
 */
export declare const notAFile: import("#core").Code;
export declare const notADirectory: import("#core").Code;
/** Its issues say per file whether --replace helps, since a command may not take it. */
export declare const alreadyExists: import("#core").Code;
/** Only for a path the caller chose; the same error at a file of the tool is SYSTEM_REFUSED. */
export declare const pathRefused: import("#core").Code;
export declare const rootNotFound: import("#core").Code;

import type { Action } from '#core';
/**
 * Lowercase letters, digits and hyphens, from a letter or digit on, at most 64 characters: the
 * form Claude Code gives skill names. An allow-list, since the name becomes a directory under
 * `~/.claude/skills/`, so no `/`, `.` or other sign reaches the path.
 */
export declare const SKILL_NAME: RegExp;
/** The word of adx's own command. */
export declare const SCHEMA_COMMAND = "schema";
/** What each action asks the caller to do, in the order of the guide's table of actions. */
export declare const ACTIONS: readonly (readonly [Action | 'none', string])[];
/** Each limit a call meets, from the one constant that sets it. */
export declare const LIMITS: {
    limit: string;
    most: number;
    unit: string;
    description: string;
}[];
/** Two spaces between the longest field name and its value. */
export declare const GAP = 2;
/** Three spaces between the longest command and what it does, as the guide's start answer shows. */
export declare const COLUMN_GAP = 3;
/** A control character, C0, DEL and C1, by its Unicode category Cc, but the line break and tab. */
export declare const CONTROL: RegExp;
/** The name of the option, which no root may take either. */
export declare const VERSION_OPTION = "version";

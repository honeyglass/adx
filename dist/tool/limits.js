/**
 * The constants of tool/.
 *
 * SKILL_NAME: the form of the name a tool gives its skill.
 * SCHEMA_COMMAND, VERSION_OPTION: the word of adx's own command, and the name of the option
 * --version.
 * ACTIONS, LIMITS: what each action asks the caller, and each limit a call meets, for `schema`.
 * GAP, COLUMN_GAP, CONTROL: the spaces between the columns of the terminal form, and the control
 * characters it escapes.
 *
 * @example if (SKILL_NAME.test(shell.skill) === false) return [declaration.issue(message)];
 */
import { LARGE_OUTPUT, LONG_LIST, PAGE_SIZE } from '#command';
import { STDIN_LIMIT } from '#core';
import { CHANGES_BYTES, CHANGES_LIMIT, NAME_BYTES } from '#files';
import { PAUSE_MS, REDIRECTS, RESPONSE_BYTES, RETRIES, TIMEOUT_MS } from '#remote';
/**
 * Lowercase letters, digits and hyphens, from a letter or digit on, at most 64 characters: the
 * form Claude Code gives skill names. An allow-list, since the name becomes a directory under
 * `~/.claude/skills/`, so no `/`, `.` or other sign reaches the path.
 */
export const SKILL_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;
/** The word of adx's own command. */
export const SCHEMA_COMMAND = 'schema';
/** What each action asks the caller to do, in the order of the guide's table of actions. */
export const ACTIONS = [
    ['fix', 'the caller fixes the input: change the call and run it again'],
    ['ask', 'only the person can solve it: stop and ask'],
    ['retry', 'a later call may succeed: call again later'],
    ['bug', 'the tool broke: stop and tell the person'],
];
/** Each limit a call meets, from the one constant that sets it. */
export const LIMITS = [
    {
        limit: 'stdin',
        most: STDIN_LIMIT,
        unit: 'characters',
        description: 'the input --input - reads from stdin; more is INPUT_TOO_LARGE',
    },
    {
        limit: 'page',
        most: PAGE_SIZE,
        unit: 'items',
        description: 'one page of a list that names no page size of its own',
    },
    {
        limit: 'array',
        most: LONG_LIST,
        unit: 'entries',
        description: 'one array in the answer of a read without an output schema; more is a DECLARATION bug',
    },
    {
        limit: 'output',
        most: LARGE_OUTPUT,
        unit: 'bytes',
        description: 'the output of a read without an output schema; more is a DECLARATION bug',
    },
    {
        limit: 'changes',
        most: CHANGES_LIMIT,
        unit: 'entries',
        description: 'each list of changes a replace answers; more counts the rest',
    },
    {
        limit: 'changes file',
        most: CHANGES_BYTES,
        unit: 'bytes',
        description: 'the old file a replace reads for its changes; a larger one changes as a whole',
    },
    {
        limit: 'name',
        most: NAME_BYTES,
        unit: 'bytes',
        description: 'one name of a file or directory in a path',
    },
    {
        limit: 'server response',
        most: RESPONSE_BYTES,
        unit: 'bytes',
        description: 'the response adx reads from a server',
    },
    {
        limit: 'server timeout',
        most: TIMEOUT_MS,
        unit: 'milliseconds',
        description: 'one try of a request to a server and its response',
    },
    {
        limit: 'server redirects',
        most: REDIRECTS,
        unit: 'redirects',
        description: 'the redirects a public remote follows in one try',
    },
    {
        limit: 'server retries',
        most: RETRIES,
        unit: 'tries',
        description: 'the tries of a read again, after a network error, a 429 or a 503',
    },
    {
        limit: 'server pause',
        most: PAUSE_MS,
        unit: 'milliseconds',
        description: 'the pause before the first try again; each further pause is twice the one before',
    },
];
/** Two spaces between the longest field name and its value. */
export const GAP = 2;
/** Three spaces between the longest command and what it does, as the guide's start answer shows. */
export const COLUMN_GAP = 3;
/** A control character, C0, DEL and C1, by its Unicode category Cc, but the line break and tab. */
export const CONTROL = /(?![\n\t])\p{Cc}/gu;
/** The name of the option, which no root may take either. */
export const VERSION_OPTION = 'version';

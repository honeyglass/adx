import { PAGE_SIZE } from '#command';
import { STDIN_LIMIT, VALUES_LIMIT } from '#core';
import { CHANGES_BYTES, CHANGES_LIMIT, NAME_BYTES } from '#files';
import { PAUSE_MS, REDIRECTS, RESPONSE_BYTES, RETRIES, TIMEOUT_MS } from '#remote';
export const SKILL_NAME = /^[a-z0-9][a-z0-9-]{0,63}$/;
export const ACTIONS = [
    ['none', 'the call succeeded: read result and next'],
    ['fix', 'the caller fixes the input: change the call and run it again'],
    ['ask', 'only the person can solve it: stop and ask'],
    ['retry', 'a later call may succeed: call again later'],
    ['bug', 'the tool broke: stop and tell the person'],
];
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
        limit: 'issue values',
        most: VALUES_LIMIT,
        unit: 'values',
        description: 'the values an issue names for its field; it names none of a longer list',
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
export const GAP = 2;
export const COLUMN_GAP = 3;
export const CONTROL = /(?![\n\t])\p{Cc}/gu;
export const VERSION_OPTION = 'version';

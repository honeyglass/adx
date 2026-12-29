export const CHAIN_LIMIT = 10;
export const STDIN_LIMIT = 1_048_576;
export const VALUES_LIMIT = 50;
export const SCHEMA_PARTS_LIMIT = 10_000;
export const SAID_LINES = 20;
export const SAID_CHARACTERS = 2_000;
export const REFUSING_KEY = {};
export const HELD_KEY = {};
export const UNRAISED_PARTS = {
    action: 'bug',
    message: 'an issue was made without a code',
    hint: 'Raise an issue with code().at(place, message) or code().issue(message)',
};
export const DECLARATION_FACTS = {
    code: 'DECLARATION',
    action: 'bug',
    hint: 'Stop and tell the person: the declaration of the tool is wrong where the message says',
};
export const NAME_FORMS = {
    tool: {
        form: /^[a-z0-9][a-z0-9-]{0,63}$/,
        called: 'the tool name',
        says: 'name of lowercase letters, digits and -, of at most 64 characters',
    },
    root: {
        form: /^[A-Za-z0-9][A-Za-z0-9-]*$/,
        called: 'the root',
        says: 'name of letters, digits and -, not first',
    },
    kind: {
        form: /^[A-Za-z0-9][A-Za-z0-9-]*$/,
        called: 'the stored kind',
        says: 'name of letters, digits and -, not first',
    },
    program: {
        form: /^[A-Za-z0-9][A-Za-z0-9-]*$/,
        called: 'the program',
        says: 'name of letters, digits and -, not first',
    },
    code: {
        form: /^[A-Z][A-Z0-9_]*$/,
        called: 'the code',
        says: 'name of capital letters, digits and _, from a letter on',
    },
    version: {
        form: /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/,
        called: 'the version',
        says: "token of RFC 9110: letters, digits and !#$%&'*+-.^_`|~",
    },
    variable: {
        form: /^[A-Za-z_][A-Za-z0-9_]*$/,
        called: 'the variable',
        says: 'name of letters, digits and _, not a digit first',
    },
};
export const STRUCK = '***';
export const NOTHING_CHANGED = 'Nothing was changed.';
export const UNKNOWN_STATE = 'The call stopped at an error; what it changed before is not known.';
export const UNSEEN_STATE = 'The call was applied; what it changed beside files and requests is not known.';
// A definition: the statuses the guide names for the action retry.
export const BUSY_STATUSES = new Set([408, 429, 502, 503, 504]);
// A definition: the statuses the guide names for ACCESS_REFUSED.
export const ACCESS_STATUSES = new Set([401, 403]);
// A definition: Node's system errors and dns codes (nodejs.org/api/errors.html, dns.html), and the
// connect and timeout errors of undici.
export const NETWORK_CODES = new Set([
    'ECONNABORTED',
    'ECONNREFUSED',
    'ECONNRESET',
    'EAI_AGAIN',
    'EHOSTUNREACH',
    'ENETUNREACH',
    'ENOTFOUND',
    'ETIMEDOUT',
    'UND_ERR_BODY_TIMEOUT',
    'UND_ERR_CONNECT_TIMEOUT',
    'UND_ERR_HEADERS_TIMEOUT',
    'UND_ERR_SOCKET',
]);
export const MOCKS_ONLY_VARIABLE = 'ADX_MOCKS_ONLY';
export const MOCK_ORIGINS_VARIABLE = 'ADX_MOCK_ORIGINS';
export const KIT_ORIGIN = /^http:\/\/127\.0\.0\.1:\d{1,5}$/;
export const PROGRAM_ROUTE = '/adx-kit/program/';
export const KIT_TOKEN = 'adx-kit-token';
export const NOT_ONE_LINE = /[\p{Cc}\p{Zl}\p{Zp}]/u;
export const LAYOUT_CHARACTERS = /[\n\r\t]/g;
export const KNOWN_SCHEMA_KINDS = new Set([
    'object',
    'array',
    'tuple',
    'record',
    'union',
    'intersection',
    'string',
    'number',
    'bigint',
    'boolean',
    'date',
    'enum',
    'literal',
    'template_literal',
    'null',
    'undefined',
    'void',
    'never',
    'nan',
    'symbol',
    'file',
    'any',
    'unknown',
]);
export const DECIMAL = /^[+-]?\d+(\.\d+)?$/;
export const SCHEMA_COMMAND = 'schema';
export const SHOWING = /^[[\p{L}\p{M}\p{N}\p{P}\p{S} ]--\p{Default_Ignorable_Code_Point}]*$/v;
export const WORD_CONTROL = /[\x00-\x08\x0b-\x1f\x7f]/;
export const TRAILING_BACKSLASH = /(?<!\\)(?:\\\\)*\\$/;
export const LINE_BLANK = /^[ \t]*$/;
// `=` is not first, since zsh expands such a word to the path of a program.
export const BARE = /^[A-Za-z0-9_@%+:,./-][A-Za-z0-9_@%+=:,./-]*$/;
export const QUOTED_PLACEHOLDER = 'q';

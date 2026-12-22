/**
 * The constants of core/.
 *
 * CHAIN_LIMIT, STDIN_LIMIT, VALUES_LIMIT: the most causes read, characters of stdin, values named.
 * SAID_LINES, SAID_CHARACTERS, STRUCK: what a message quotes of the other side, and of a secret.
 * NOTHING_CHANGED, UNKNOWN_STATE, UNSEEN_STATE: what a call left.
 * UNRAISED_PARTS, DECLARATION_FACTS: what an issue made without a code, or a message, holds.
 * REFUSING_KEY, HELD_KEY: the keys of a call: that it answers a refusal, and its record of a hold.
 * BUSY_STATUSES, ACCESS_STATUSES, NETWORK_CODES: how issueOf sorts an error nobody mapped.
 * MOCKS_ONLY_VARIABLE, MOCK_ORIGINS_VARIABLE, KIT_ORIGIN, PROGRAM_ROUTE, KIT_TOKEN: what the test
 * kit and a tool it runs as a program agree on.
 * NAME_FORMS, DECIMAL, SCHEMA_COMMAND: the forms of each name and number, and the word `schema`.
 * NOT_ONE_LINE, LAYOUT_CHARACTERS, KNOWN_SCHEMA_KINDS: the characters off one line, the layout of
 * many lines, and the kinds of schema the walks know.
 * SHOWING, WORD_CONTROL, TRAILING_BACKSLASH, LINE_BLANK, BARE, QUOTED_PLACEHOLDER: the characters
 * of a shell's words.
 *
 * @example if (depth === CHAIN_LIMIT) return undefined;
 */
import type { Parts } from './issue.ts';

/** Ten, as causeText of @honeyglass/utils reads, so a cause that names itself ends. */
export const CHAIN_LIMIT = 10;

/** A mebibyte of text, far beyond the input of any command, so only a mistake reaches it. */
export const STDIN_LIMIT = 1_048_576;

/**
 * Fifty values, the longest list an issue names: it names a list whole or not at all, so a refusal
 * does not fill the context of an agent, and none reads a part of a list as the whole.
 */
export const VALUES_LIMIT = 50;

/** Twenty: the last lines of the other side's text hold the error, and a message stays short. */
export const SAID_LINES = 20;

/**
 * Two thousand characters of those lines, counted in the text before it is quoted, so one long
 * line keeps only its end; a character written as its bytes takes up to 16 characters in quotes.
 */
export const SAID_CHARACTERS = 2_000;

/** The key a call holds true under while it answers a refusal; only its identity counts. */
export const REFUSING_KEY = {};

/**
 * The key a call keeps its record `{ isHeld, outer }` under: whether a request was held back, and
 * the record of the call it runs inside, if any.
 */
export const HELD_KEY = {};

/** The parts of an issue made with no parts, such as `new Issue()`: the maker has a bug. */
export const UNRAISED_PARTS: Parts = {
  action: 'bug',
  message: 'an issue was made without a code',
  hint: 'Raise an issue with code().at(place, message) or code().issue(message)',
};

/**
 * The name, action and hint of DECLARATION, as factsOf answers them. issues.ts declares the code
 * from them, and code.ts raises them for an issue without a message: issues.ts calls code() as it
 * loads, so code.ts cannot import the code itself.
 */
export const DECLARATION_FACTS = {
  code: 'DECLARATION',
  action: 'bug',
  hint: 'Stop and tell the person: the declaration of the tool is wrong where the message says',
} as const;

/** Each form, what its name is called, and the words that say the form. */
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
  // A token of RFC 9110 section 5.6.2, the form 10.1.5 gives `user-agent`, where it ends up.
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
} as const;

/** What a secret is struck out with. */
export const STRUCK = '***';

export const NOTHING_CHANGED = 'Nothing was changed.';

/** What an error left when nobody said: adx cannot know what the call changed before it. */
export const UNKNOWN_STATE = 'The call stopped at an error; what it changed before is not known.';

/**
 * What a real run left whose apply ran with no file written and no request sent: adx sees no more.
 */
export const UNSEEN_STATE =
  'The call was applied; what it changed beside files and requests is not known.';

/** The statuses a later call may pass: a definition, the guide's row of action retry. */
export const BUSY_STATUSES = new Set([408, 429, 502, 503, 504]);

/** The statuses that refuse access: a definition, the guide's row of ACCESS_REFUSED. */
export const ACCESS_STATUSES = new Set([401, 403]);

/**
 * The codes of no connection and of a timeout: a definition, from Node's common system errors
 * and dns codes (nodejs.org/api/errors.html, nodejs.org/api/dns.html), and the connect and
 * timeout errors of undici, which fetch keeps as its cause.
 */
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

/**
 * Set by the test kit only, to a token no program can guess. Any value closes the network and the
 * programs of a tool, and the refusal of a closed request or run ends with the token, so the kit
 * knows it its own.
 */
export const MOCKS_ONLY_VARIABLE = 'ADX_MOCKS_ONLY';

/** The origins of the mocks the kit serves, joined by commas; a closed program reaches only them. */
export const MOCK_ORIGINS_VARIABLE = 'ADX_MOCK_ORIGINS';

/**
 * Plain http to 127.0.0.1 at a port, as node/serve.ts serves each mock: an allow-list by form, so
 * an origin a program names in ADX_MOCK_ORIGINS off the machine is none.
 */
export const KIT_ORIGIN = /^http:\/\/127\.0\.0\.1:\d{1,5}$/;

/**
 * The path the kit's own origin answers, and no server of a remote's mock, followed by the name
 * of the program, which has the form of a key, so it is one part of a path.
 */
export const PROGRAM_ROUTE = '/adx-kit/program/';

/**
 * The token every request carries under ADX_MOCKS_ONLY, in place of the one of its variable: a
 * program cannot tell the kit from a caller posing as it, so no secret leaves.
 */
export const KIT_TOKEN = 'adx-kit-token';

/** A control character, or a line or paragraph separator: none shows on one line. */
export const NOT_ONE_LINE = /[\p{Cc}\p{Zl}\p{Zp}]/u;

/** The line breaks and the tab that text of many lines holds. */
export const LAYOUT_CHARACTERS = /[\n\r\t]/g;

/**
 * The kinds of schema the walks know: each one they look into, and each that holds no key Zod
 * would drop and no plain string. An allow-list, so a kind they cannot look into, such as a map,
 * a set or a custom check, is refused, never let through unchecked.
 */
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

/** A sign, digits, and a fraction: the one form argv reads and a step writes. */
export const DECIMAL = /^[+-]?\d+(\.\d+)?$/;

/** The word of adx's own command. */
export const SCHEMA_COMMAND = 'schema';

/** The characters that show: letters, marks, numbers, punctuation, symbols and the plain space. */
export const SHOWING = /^[[\p{L}\p{M}\p{N}\p{P}\p{S} ]--\p{Default_Ignorable_Code_Point}]*$/v;

/** The controls of ASCII but the tab, which parts words, and the line feed, which parts lines. */
export const WORD_CONTROL = /[\x00-\x08\x0b-\x1f\x7f]/;

/** An odd run of backslashes at the end: the last one escapes nothing. */
export const TRAILING_BACKSLASH = /(?<!\\)(?:\\\\)*\\$/;

/** What may stand before and after the one command. */
export const LINE_BLANK = /^[ \t]*$/;

/**
 * The signs a POSIX shell, bash and zsh read as text outside quotes, anywhere in a word, and `=`
 * not first, which zsh expands to a program's path: an allow-list, so a sign not named, such as
 * `~`, `#`, `^`, `!` or a backslash, is quoted when adx writes it and refused when it reads it.
 */
export const BARE = /^[A-Za-z0-9_@%+:,./-][A-Za-z0-9_@%+=:,./-]*$/;

/** What a quoted part or sign reads as in a word, for BARE: text, whatever signs it holds. */
export const QUOTED_PLACEHOLDER = 'q';

import type { Parts } from './issue.ts';
export declare const CHAIN_LIMIT = 10;
export declare const STDIN_LIMIT = 1048576;
export declare const VALUES_LIMIT = 50;
export declare const SCHEMA_PARTS_LIMIT = 10000;
export declare const SAID_LINES = 20;
export declare const SAID_CHARACTERS = 2000;
export declare const REFUSING_KEY: {};
export declare const HELD_KEY: {};
export declare const UNRAISED_PARTS: Parts;
export declare const DECLARATION_FACTS: {
    readonly code: "DECLARATION";
    readonly action: "bug";
    readonly hint: "Stop and tell the person: the declaration of the tool is wrong where the message says";
};
export declare const NAME_FORMS: {
    readonly tool: {
        readonly form: RegExp;
        readonly called: "the tool name";
        readonly says: "name of lowercase letters, digits and -, of at most 64 characters";
    };
    readonly root: {
        readonly form: RegExp;
        readonly called: "the root";
        readonly says: "name of letters, digits and -, not first";
    };
    readonly kind: {
        readonly form: RegExp;
        readonly called: "the stored kind";
        readonly says: "name of letters, digits and -, not first";
    };
    readonly program: {
        readonly form: RegExp;
        readonly called: "the program";
        readonly says: "name of letters, digits and -, not first";
    };
    readonly code: {
        readonly form: RegExp;
        readonly called: "the code";
        readonly says: "name of capital letters, digits and _, from a letter on";
    };
    readonly version: {
        readonly form: RegExp;
        readonly called: "the version";
        readonly says: "token of RFC 9110: letters, digits and !#$%&'*+-.^_`|~";
    };
    readonly variable: {
        readonly form: RegExp;
        readonly called: "the variable";
        readonly says: "name of letters, digits and _, not a digit first";
    };
};
export declare const STRUCK = "***";
export declare const NOTHING_CHANGED = "Nothing was changed.";
export declare const UNKNOWN_STATE = "The call stopped at an error; what it changed before is not known.";
export declare const UNSEEN_STATE = "The call was applied; what it changed beside files and requests is not known.";
export declare const BUSY_STATUSES: Set<number>;
export declare const ACCESS_STATUSES: Set<number>;
export declare const NETWORK_CODES: Set<string>;
export declare const MOCKS_ONLY_VARIABLE = "ADX_MOCKS_ONLY";
export declare const MOCK_ORIGINS_VARIABLE = "ADX_MOCK_ORIGINS";
export declare const KIT_ORIGIN: RegExp;
export declare const PROGRAM_ROUTE = "/adx-kit/program/";
export declare const KIT_TOKEN = "adx-kit-token";
export declare const NOT_ONE_LINE: RegExp;
export declare const LAYOUT_CHARACTERS: RegExp;
export declare const KNOWN_SCHEMA_KINDS: Set<string>;
export declare const DECIMAL: RegExp;
export declare const SCHEMA_COMMAND = "schema";
export declare const SHOWING: RegExp;
export declare const WORD_CONTROL: RegExp;
export declare const TRAILING_BACKSLASH: RegExp;
export declare const LINE_BLANK: RegExp;
export declare const BARE: RegExp;
export declare const QUOTED_PLACEHOLDER = "q";

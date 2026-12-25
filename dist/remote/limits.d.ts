import type { Sent } from './line.ts';
export declare const RETRIES = 3;
export declare const PAUSE_MS = 200;
export declare const TIMEOUT_MS = 30000;
export declare const REDIRECTS = 5;
export declare const RESPONSE_BYTES = 16777216;
export declare const SCHEMES: Set<string>;
export declare const LOOPBACK_HOSTS: Set<string>;
export declare const TOKEN_CHARACTERS: RegExp;
export declare const HIGHEST: {
    timeout: number;
    bytes: number;
    redirects: number;
};
export declare const LIMIT_KEYS: readonly ["timeout", "bytes", "redirects"];
export declare const RETRY_STATUSES: Set<number>;
export declare const REDIRECT_STATUSES: Set<number>;
export declare const RESPONSE_TYPES: Set<string>;
export declare const OUTCOMES: readonly [Sent['outcome'], string][];

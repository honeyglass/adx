import type { Sent } from './line.ts';

export const RETRIES = 3;

export const PAUSE_MS = 200;

export const TIMEOUT_MS = 30_000;

export const REDIRECTS = 5;

export const RESPONSE_BYTES = 16_777_216;

export const SCHEMES = new Set(['http:', 'https:']);

export const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export const TOKEN_CHARACTERS = /^[\x21-\x7e]+$/;

export const HIGHEST = { timeout: TIMEOUT_MS, bytes: RESPONSE_BYTES, redirects: REDIRECTS };

export const LIMIT_KEYS = ['timeout', 'bytes', 'redirects'] as const;

export const RETRY_STATUSES = new Set([429, 503]);

// A definition: RFC 9110, 15.4, the statuses that lead on to the URL of their `location`.
export const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

export const RESPONSE_TYPES = new Set(['bytes', 'text']);

export const OUTCOMES: readonly [Sent['outcome'], string][] = [
  ['responded', 'Responded'],
  ['refused', 'Refused'],
  ['pending', 'Sent without a response, may have taken effect'],
];

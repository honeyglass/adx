/**
 * The constants of node/.
 *
 * PROGRAM_MS: how long one call of a tool as a program may run in the test kit.
 * BODY_BYTES: how much of the body of a request a mock's server reads.
 * PIPES_MS: how long a started process is waited for after its end or its time, for its output.
 * CHUNK_BYTES, MISSING_ERRORS: the most one read of a file takes, and the errors of a path that is
 * not there.
 * SPECIAL_V4, GLOBAL_V6, SPECIAL_V6: the blocks of addresses a public address lies outside or in.
 * IDENTITY_ENCODINGS, ACCEPT_ENCODING: the encodings of a body as it came, and those adx asks for.
 * SIGNAL_EXIT_CODES, INTERRUPTS: the exit codes of a run a signal ended, and the signals that
 * close a run.
 * OWNER_MODE, UNESCAPED_PATH: what the owner needs to empty a directory, and the form of the path
 * of a directory adx makes.
 *
 * @example spawn(file, args, { timeout: PROGRAM_MS });
 */
/** Ten seconds, far beyond the tenth of a second one call takes, so only a hang reaches it. */
export const PROGRAM_MS = 10_000;
/** A mebibyte, far beyond the arguments of any run a tool posts to the kit. */
export const BODY_BYTES = 1_048_576;
/**
 * A tenth of a second: what a process wrote before it ended lies in its pipes and is read at
 * once, so only a child that left its group and holds the output open reaches this.
 */
export const PIPES_MS = 100;
/** Sixty-four KiB, the most one read takes, so a large limit allocates no more than the file. */
export const CHUNK_BYTES = 65_536;
/** The codes of a path that is not there: a definition, from Node's common system errors. */
export const MISSING_ERRORS = new Set(['ENOENT', 'ENOTDIR']);
/**
 * A definition, from https://www.iana.org/assignments/iana-ipv4-special-registry, every block,
 * plus 224.0.0.0/4 from https://www.iana.org/assignments/multicast-addresses.
 */
export const SPECIAL_V4 = [
    '0.0.0.0/8',
    '10.0.0.0/8',
    '100.64.0.0/10',
    '127.0.0.0/8',
    '169.254.0.0/16',
    '172.16.0.0/12',
    '192.0.0.0/24',
    '192.0.2.0/24',
    '192.31.196.0/24',
    '192.52.193.0/24',
    '192.88.99.0/24',
    '192.168.0.0/16',
    '192.175.48.0/24',
    '198.18.0.0/15',
    '198.51.100.0/24',
    '203.0.113.0/24',
    '224.0.0.0/4',
    '240.0.0.0/4',
    '255.255.255.255/32',
];
/** The allow-list: global unicast, from https://www.iana.org/assignments/ipv6-address-space. */
export const GLOBAL_V6 = ['2000::/3'];
/**
 * The blocks inside 2000::/3 of https://www.iana.org/assignments/iana-ipv6-special-registry,
 * which narrow the allow-list as the registry defines it.
 */
export const SPECIAL_V6 = [
    '2001::/23',
    '2001:db8::/32',
    '2002::/16',
    '2620:4f:8000::/48',
    '3fff::/20',
];
/** No encoding: the body as it came; `identity` names none (RFC 9110 section 8.4.1). */
export const IDENTITY_ENCODINGS = new Set(['', 'identity']);
/** The encodings adx asks for, as fetch did. */
export const ACCEPT_ENCODING = 'gzip, deflate, br';
/** Exit codes of a program a signal ended, as a shell reports them: 128 and the signal. */
export const SIGNAL_EXIT_CODES = [
    ['SIGINT', 130],
    ['SIGTERM', 143],
];
/**
 * An allow-list: the signals adx closes a live run on. Any other signal that ends the process,
 * such as SIGQUIT, leaves what is held, as a hard kill does.
 */
export const INTERRUPTS = ['SIGINT', 'SIGTERM', 'SIGHUP'];
/** What the owner needs on a directory to empty it: to list it, to write it and to search it. */
export const OWNER_MODE = 0o700;
/**
 * A property of the directory adx makes: its path holds only the unreserved characters of RFC 3986
 * section 2.3 and `/`, so it reads the same as a plain path, inside a URL and inside an XML text,
 * and an author who cannot read it has nothing to escape. The name adx adds, `adx-run-` and the
 * letters and digits of mkdtemp, keeps to it.
 */
export const UNESCAPED_PATH = /^[A-Za-z0-9._~/-]+$/;

export const PROGRAM_MS = 10_000;
export const BODY_BYTES = 1_048_576;
export const PIPES_MS = 100;
export const CHUNK_BYTES = 65_536;
// A definition: Node's common system errors for a path that is not there.
export const MISSING_ERRORS = new Set(['ENOENT', 'ENOTDIR']);
// A definition: every block of www.iana.org/assignments/iana-ipv4-special-registry, and 224.0.0.0/4
// of www.iana.org/assignments/multicast-addresses.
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
// The allow-list: global unicast of www.iana.org/assignments/ipv6-address-space.
export const GLOBAL_V6 = ['2000::/3'];
// Narrows GLOBAL_V6 as www.iana.org/assignments/iana-ipv6-special-registry defines it.
export const SPECIAL_V6 = [
    '2001::/23',
    '2001:db8::/32',
    '2002::/16',
    '2620:4f:8000::/48',
    '3fff::/20',
];
// A definition: RFC 9110, 8.4.1, where `identity` names no encoding.
export const IDENTITY_ENCODINGS = new Set(['', 'identity']);
export const ACCEPT_ENCODING = 'gzip, deflate, br';
export const SIGNAL_EXIT_CODES = [
    ['SIGINT', 130],
    ['SIGTERM', 143],
];
export const INTERRUPTS = ['SIGINT', 'SIGTERM', 'SIGHUP'];
export const OWNER_MODE = 0o700;
// The path of a run's directory reads the same in an argument, a URL and an XML text, so an author,
// who never sees it, has nothing to escape. The signs: `/` and RFC 3986, 2.3.
export const UNESCAPED_PATH = /^[A-Za-z0-9._~/-]+$/;

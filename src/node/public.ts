/**
 * Which IP addresses are public: the ones a public remote may connect to (decision 99).
 *
 * isPublic: whether a host is a public address, or undefined for a host that is a name.
 * NoPublicAddress, publicLookup, resolveAll: the error of a name with no public address, the
 * lookup through a resolver that raises it where a request connects, and Node's resolver.
 *
 * IPv6 is an allow-list: only global unicast, 2000::/3 of the IANA IPv6 Address Space registry,
 * minus the blocks of the IANA IPv6 Special-Purpose Address Registry inside it. So a mapped
 * IPv4 address, NAT64, a unique local or a link-local address lies outside and is refused. IPv4
 * has no such prefix, so its blocks that are not public are a definition: every block of the
 * IANA IPv4 Special-Purpose Address Registry, whatever its "Globally Reachable" column says,
 * and 224.0.0.0/4 of the IANA IPv4 Multicast Address Space Registry. A name is resolved where
 * the request connects, so the address that is checked is the one connected to.
 *
 * @example const options = { lookup: publicLookup(resolveAll) }; // of https.request
 */
import type { LookupAddress } from 'node:dns';
import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import type { LookupFunction } from 'node:net';
import { $try } from '@honeyglass/utils/ts';

/**
 * A definition, from https://www.iana.org/assignments/iana-ipv4-special-registry, every block,
 * plus 224.0.0.0/4 from https://www.iana.org/assignments/multicast-addresses.
 */
const SPECIAL_V4 = [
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
const GLOBAL_V6 = ['2000::/3'];

/**
 * The blocks inside 2000::/3 of https://www.iana.org/assignments/iana-ipv6-special-registry,
 * which narrow the allow-list as the registry defines it.
 */
const SPECIAL_V6 = ['2001::/23', '2001:db8::/32', '2002::/16', '2620:4f:8000::/48', '3fff::/20'];

const specialV4 = blocksOf(SPECIAL_V4, 'ipv4');
const globalV6 = blocksOf(GLOBAL_V6, 'ipv6');
const specialV6 = blocksOf(SPECIAL_V6, 'ipv6');

/**
 * @param host - a host as the WHATWG parser writes it, an IPv6 address in brackets
 * @returns whether it is a public address, or undefined for a name
 */
export function isPublic(host: string) {
  const address = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  switch (isIP(address)) {
    case 4:
      return specialV4.check(address, 'ipv4') === false;
    case 6:
      return globalV6.check(address, 'ipv6') && specialV6.check(address, 'ipv6') === false;
    default:
      return undefined;
  }
}

/** Raised where a public request connects, before anything is sent. */
export class NoPublicAddress extends Error {
  readonly host: string;

  constructor(host: string) {
    super(`${host} resolves to no public address`);
    this.name = 'NoPublicAddress';
    this.host = host;
  }
}

type Done = Parameters<LookupFunction>[2];
export type Resolve = (host: string) => Promise<LookupAddress[]>;

/** Every address of a name, in the order the system gives them. */
export const resolveAll: Resolve = host => lookup(host, { all: true, verbatim: true });

/**
 * The lookup of a public request: the first public address of the name, or NoPublicAddress.
 *
 * Node calls it with `all` when it tries several addresses in turn, and wants one address
 * otherwise; both get only public ones.
 *
 * @param resolve - every address of a name, from the system or from a test
 * @returns the lookup Node calls where the request connects
 */
export const publicLookup =
  (resolve: Resolve): LookupFunction =>
  (host, options, done) =>
    void lookedUp(resolve, host, options.all === true, done);

// Started with void, so every error reaches the request through done: one of the resolver, and
// one of reading its answer, such as an entry with no address or an answer that is no list.
async function lookedUp(resolve: Resolve, host: string, all: boolean, done: Done) {
  const found = await $try(async () => firstPublic(await resolve(host), host));
  if (found.error !== null) return done(found.error, '');
  const address = found.data;
  if (all) return done(null, [address]);
  done(null, address.address, address.family);
}

/** @throws NoPublicAddress when no address of the name is public */
function firstPublic(entries: LookupAddress[], host: string) {
  const address = entries.find(entry => isPublic(entry.address) === true);
  if (address === undefined) throw new NoPublicAddress(host);
  return address;
}

function blocksOf(blocks: readonly string[], family: 'ipv4' | 'ipv6') {
  const list = new BlockList();
  for (const block of blocks) {
    const [network = '', prefix = ''] = block.split('/');
    list.addSubnet(network, Number(prefix), family);
  }
  return list;
}

import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import { $try } from '@honeyglass/utils/ts';
import { GLOBAL_V6, SPECIAL_V4, SPECIAL_V6 } from "./limits.js";
const specialV4 = blocksOf(SPECIAL_V4, 'ipv4');
const globalV6 = blocksOf(GLOBAL_V6, 'ipv6');
const specialV6 = blocksOf(SPECIAL_V6, 'ipv6');
// IPv6 is an allow-list; IPv4 has no public prefix, so IANA defines what is not public.
export function isPublic(host) {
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
export class NoPublicAddress extends Error {
    host;
    constructor(host) {
        super(`${host} resolves to no public address`);
        this.name = 'NoPublicAddress';
        this.host = host;
    }
}
export const resolveAll = host => lookup(host, { all: true, verbatim: true });
export const publicLookup = (resolve) => (host, options, done) => void lookedUp(resolve, host, options.all === true, done);
async function lookedUp(resolve, host, all, done) {
    const found = await $try(async () => firstPublic(await resolve(host), host));
    if (found.error !== null)
        return done(found.error, '');
    const address = found.data;
    if (all)
        return done(null, [address]);
    done(null, address.address, address.family);
}
function firstPublic(entries, host) {
    const address = entries.find(entry => isPublic(entry.address) === true);
    if (address === undefined)
        throw new NoPublicAddress(host);
    return address;
}
function blocksOf(blocks, family) {
    const list = new BlockList();
    for (const block of blocks) {
        const [network = '', prefix = ''] = block.split('/');
        list.addSubnet(network, Number(prefix), family);
    }
    return list;
}

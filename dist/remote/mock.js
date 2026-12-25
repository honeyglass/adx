import { serverOf } from "./address.js";
const replies = new WeakMap();
const tables = new WeakMap();
const hearers = new WeakMap();
export function reply(status, body, headers = {}) {
    const made = { status };
    const named = Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value]);
    replies.set(made, { body, headers: Object.fromEntries(named) });
    return made;
}
export function mock(remote, routes) {
    return routed(remote, routes);
}
export function routed(remote, routes) {
    const made = { remote };
    tables.set(made, routes);
    return made;
}
export function heard(made, hear) {
    const copy = { remote: made.remote };
    tables.set(copy, tables.get(made));
    hearers.set(copy, hear);
    return copy;
}
export async function mockResponse(made, method, rel) {
    const table = tables.get(made);
    const routes = isTable(table) ? table : {};
    const route = `${method} ${rel}`;
    const open = serverOf(made.remote)?.public === true;
    hearers.get(made)?.(route);
    if (Object.hasOwn(routes, route) === false) {
        return response(404, contentOf({ error: `no route ${route}` }, open), {});
    }
    const value = routes[route];
    if (isReply(value)) {
        const { body, headers } = replies.get(value) ?? { body: undefined, headers: {} };
        return response(value.status, contentOf(body, open), headers);
    }
    return response(200, contentOf(value ?? null, open), {});
}
const isTable = (value) => typeof value === 'object' && value !== null;
const isBytes = (value) => value instanceof Uint8Array;
const isReply = (value) => typeof value === 'object' && value !== null && replies.has(value);
function contentOf(value, open) {
    if (isBytes(value))
        return { body: { bytes: value }, type: 'application/octet-stream' };
    if (open && typeof value === 'string') {
        return { body: { text: value }, type: 'text/plain; charset=utf-8' };
    }
    const text = value === undefined ? '' : JSON.stringify(value);
    return { body: { text }, type: 'application/json' };
}
const response = (status, content, headers) => ({
    status,
    headers: { 'content-type': content.type, ...headers },
    body: content.body,
});

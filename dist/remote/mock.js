import { serverOf } from "./address.js";
const replies = new WeakMap();
const tables = new WeakMap();
const hearers = new WeakMap();
/** Each header name in lower case, as the network writes it, which is how adx reads it. */
export function reply(status, body, headers = {}) {
    const made = { status };
    const named = Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value]);
    replies.set(made, { body, headers: Object.fromEntries(named) });
    return made;
}
export function mock(remote, routes) {
    return routed(remote, routes);
}
/**
 * The mock of a remote of either form, for the test kit, whose own mock() takes a program too.
 * The routes are kept as given and read when a request asks: a value that is no table has none.
 */
export function routed(remote, routes) {
    const made = { remote };
    tables.set(made, routes);
    return made;
}
/**
 * The test kit sees through it which requests a call sent, such as a POST in a dry run.
 *
 * @param made - a mock a test made
 * @param hear - gets each route the mock responds to, such as `POST /tickets`
 * @returns a mock of the same remote that responds from the same routes
 */
export function heard(made, hear) {
    const copy = { remote: made.remote };
    tables.set(copy, tables.get(made));
    hearers.set(copy, hear);
    return copy;
}
/**
 * @param made - the mock of the remote the request goes to
 * @param method - the method of the request
 * @param rel - the path below the URL of the remote, or the whole URL of a public one
 * @returns the response of its route
 */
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
// The one form of route that is no JSON: Uint8Array is a name of the language, not of Node.
const isBytes = (value) => value instanceof Uint8Array;
const isReply = (value) => typeof value === 'object' && value !== null && replies.has(value);
// A public remote reads text and bytes as they came; a server responds with JSON, and no body is no
// value. The content type says which, as a server would.
function contentOf(value, open) {
    if (isBytes(value))
        return { body: { bytes: value }, type: 'application/octet-stream' };
    if (open && typeof value === 'string') {
        return { body: { text: value }, type: 'text/plain; charset=utf-8' };
    }
    const text = value === undefined ? '' : JSON.stringify(value);
    return { body: { text }, type: 'application/json' };
}
// A header the test gives stands over the content type of the mock.
const response = (status, content, headers) => ({
    status,
    headers: { 'content-type': content.type, ...headers },
    body: content.body,
});

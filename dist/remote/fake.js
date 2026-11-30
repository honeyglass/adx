import { serverOf } from "./address.js";
const replies = new WeakMap();
const tables = new WeakMap();
const hearers = new WeakMap();
export function reply(status, body, headers = {}) {
    const made = { status };
    replies.set(made, { body, headers });
    return made;
}
export function fake(remote, routes) {
    const made = { remote };
    tables.set(made, routes);
    return made;
}
/**
 * The test kit sees through it which requests a call sent, such as a POST in a dry run.
 *
 * @param made - a fake a test made
 * @param hear - gets each route the fake answers, such as `POST /tickets`
 * @returns a fake of the same remote that answers from the same routes
 */
export function heard(made, hear) {
    const copy = { remote: made.remote };
    tables.set(copy, tables.get(made) ?? {});
    hearers.set(copy, hear);
    return copy;
}
/**
 * @param made - the fake of the remote the request goes to
 * @param method - the method of the request
 * @param rel - the path below the address of the remote, or the whole address of a public one
 * @returns the answer of its route
 */
export async function fakeAnswer(made, method, rel) {
    const routes = tables.get(made) ?? {};
    const route = `${method} ${rel}`;
    const open = serverOf(made.remote)?.public === true;
    hearers.get(made)?.(route);
    if (Object.hasOwn(routes, route) === false) {
        return answer(404, bodyOf({ error: `no route ${route}` }, open), {});
    }
    const value = routes[route];
    if (isReply(value)) {
        const { body, headers } = replies.get(value) ?? { body: undefined, headers: {} };
        return answer(value.status, bodyOf(body, open), headers);
    }
    return answer(200, isBytes(value) ? { bytes: value } : bodyOf(value ?? null, open), {});
}
// The one form of route that is no JSON: Uint8Array is a name of the language, not of Node.
const isBytes = (value) => value instanceof Uint8Array;
const isReply = (value) => typeof value === 'object' && value !== null && replies.has(value);
// A public remote reads text as it came; a server answers JSON, and no body is no value.
function bodyOf(body, open) {
    if (body === undefined)
        return { text: '' };
    return { text: open && typeof body === 'string' ? body : JSON.stringify(body) };
}
const answer = (status, body, headers) => ({
    status,
    headers: { 'content-type': 'application/json', ...headers },
    body,
});

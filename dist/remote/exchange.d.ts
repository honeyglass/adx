import type { Act, Checked, On, Remote, Request, Schema } from '#core';
type Path = readonly (string | number)[];
type Query = Record<string, string | number | undefined>;
type Parts = {
    remote: Remote;
    path: Path;
    body: unknown;
};
/**
 * @param method - the method of the request
 * @param parts - the remote that sends it, the path and the body
 * @returns the request, which only act.send sends
 */
export declare function request(method: Request['method'], parts: Parts): Request;
/**
 * @param remote - the remote that reads
 * @param path - the parts of the path
 * @param schema - the schema of the response
 * @param options - the query, and a value for each status that is no failure here
 * @returns the checked response, or the value of a status `on` names
 * @throws a refusal of the request, action by the guide's table, after the last try
 */
export declare function read<ResponseSchema extends Schema, Statuses extends On>(remote: Remote, path: Path, schema: ResponseSchema, options: {
    query?: Query;
    on?: Statuses;
}): Promise<Checked<ResponseSchema> | Statuses[keyof Statuses]>;
export declare const act: Act;
/**
 * What `get` of a public remote answers, after the redirects the remote follows itself.
 *
 * A public remote follows a redirect itself, since the network follows none: each hop's URL
 * passes the checks of the first, and all hops of one try share its timeout.
 *
 * @param remote - the public remote that reads
 * @param url - the whole URL a field of the call named
 * @param responseType - whether the call reads the bytes, or the text, which must be UTF-8
 * @param at - that field, where every refusal of the read stands
 * @returns the bytes or the text of the last response, after its redirects
 * @throws a refusal of the read at the field, action by the guide's table, after the last try
 */
export declare function fetched(remote: Remote, url: unknown, responseType: unknown, options: unknown): Promise<Uint8Array | string>;
export {};

/**
 * A mock server of a test: a table of routes that responds in place of the server of a remote.
 *
 * Json, Reply, reply, mock, routed: a JSON value, a response with a status, the mock of one
 * remote, and the same for a remote of either form.
 * mockResponse: what a mock responds to one request.
 * heard: a mock that responds as another, and tells the test kit each route it responds to.
 *
 * A route is a method and a path below the URL of the remote, such as `GET /apps/shop-web`,
 * each part as the request encodes it; the query is no part of it. A JSON value responds 200, a
 * reply its status, body and headers, and a route the table lacks 404, as a server does for a
 * path it does not know. A public remote has no URL of its own, so its routes name the whole
 * URL, query and all, as `GET https://jobs.example.com/1`; a text responds as itself and bytes
 * as bytes, since such a remote reads no JSON. Nothing is checked when a mock is made: a test
 * makes it before the call runs.
 *
 * @example const busy = mock(api, { [`GET ${project}/tickets`]: reply(503) });
 */
import type { Incoming, Remote, RemoteMock } from '../core/index.ts';
export type Json = null | boolean | number | string | Json[] | {
    [key: string]: Json;
};
export interface Reply {
    readonly status: number;
}
type Headers = Readonly<Record<string, string>>;
/** Each header name in lower case, as the network writes it, which is how adx reads it. */
export declare function reply(status: number, body?: Json, headers?: Headers): Reply;
export declare function mock(remote: Remote<false>, routes: Record<string, Json | Reply>): RemoteMock;
export declare function mock(remote: Remote<true>, routes: Record<string, string | Uint8Array | Reply>): RemoteMock;
/**
 * The mock of a remote of either form, for the test kit, whose own mock() takes a program too.
 * The routes are kept as given and read when a request asks: a value that is no table has none.
 */
export declare function routed(remote: Remote, routes: unknown): RemoteMock;
/**
 * The test kit sees through it which requests a call sent, such as a POST in a dry run.
 *
 * @param made - a mock a test made
 * @param hear - gets each route the mock responds to, such as `POST /tickets`
 * @returns a mock of the same remote that responds from the same routes
 */
export declare function heard(made: RemoteMock, hear: (route: string) => void): RemoteMock;
/**
 * @param made - the mock of the remote the request goes to
 * @param method - the method of the request
 * @param rel - the path below the URL of the remote, or the whole URL of a public one
 * @returns the response of its route
 */
export declare function mockResponse(made: RemoteMock, method: string, rel: string): Promise<Incoming>;
export {};

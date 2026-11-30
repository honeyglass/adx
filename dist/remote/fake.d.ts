/**
 * A fake server of a test: a table of routes that answers in place of the server of a remote.
 *
 * Json, Reply, reply, fake, routed: a JSON value, an answer with a status, the fake of one
 * remote, and the same for a remote of either form.
 * fakeAnswer: what a fake answers one request.
 * heard: a fake that answers as another, and tells the test kit each route it answers.
 *
 * A route is a method and a path below the address of the remote, such as `GET /apps/shop-web`,
 * each part as the request encodes it; the query is no part of it. A JSON value answers 200, a
 * reply its status, body and headers, and a route the table lacks 404, as a server does for a
 * path it does not know. A public remote has no address of its own, so its routes name the whole
 * address, query and all, as `GET https://jobs.example.com/1`; a text answers as itself and bytes
 * as bytes, since such a remote reads no JSON (decision 99). Nothing is checked when a fake is
 * made: a test makes it before the call runs.
 *
 * @example const busy = fake(api, { [`GET ${project}/tickets`]: reply(503) });
 */
import type { Incoming, Remote, RemoteFake } from '../core/index.ts';
export type Json = null | boolean | number | string | Json[] | {
    [key: string]: Json;
};
export interface Reply {
    readonly status: number;
}
type Headers = Readonly<Record<string, string>>;
/** Each header name in lower case, as the network writes it, which is how adx reads it. */
export declare function reply(status: number, body?: Json, headers?: Headers): Reply;
export declare function fake(remote: Remote<false>, routes: Record<string, Json | Reply>): RemoteFake;
export declare function fake(remote: Remote<true>, routes: Record<string, string | Uint8Array | Reply>): RemoteFake;
/**
 * The fake of a remote of either form, for the test kit, whose own fake() takes a program too.
 * The routes are kept as given and read when a request asks: a value that is no table has none.
 */
export declare function routed(remote: Remote, routes: unknown): RemoteFake;
/**
 * The test kit sees through it which requests a call sent, such as a POST in a dry run.
 *
 * @param made - a fake a test made
 * @param hear - gets each route the fake answers, such as `POST /tickets`
 * @returns a fake of the same remote that answers from the same routes
 */
export declare function heard(made: RemoteFake, hear: (route: string) => void): RemoteFake;
/**
 * @param made - the fake of the remote the request goes to
 * @param method - the method of the request
 * @param rel - the path below the address of the remote, or the whole address of a public one
 * @returns the answer of its route
 */
export declare function fakeAnswer(made: RemoteFake, method: string, rel: string): Promise<Incoming>;
export {};

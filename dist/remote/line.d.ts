import type { Incoming, NotPublic, Outgoing, Remote, Surroundings, Unreached } from '#core';
import type { Observable } from './exchange.rxjs.ts';
type Query = Readonly<Record<string, string | number | undefined>>;
/**
 * A request ready to leave: what the network sends, the path a mock matches, the tokens a
 * message of its failure strikes out, and the URL a redirect led on to, which is the
 * server's text, so a message quotes it after its fixed parts.
 */
export type Target = {
    remote: Remote;
    outgoing: Outgoing;
    rel: string;
    what: string;
    secrets: readonly string[];
    led: string | undefined;
};
export type Sent = {
    label: string;
    outcome: 'responded' | 'refused' | 'pending';
};
type Named = {
    name: string;
    version: string;
    remotes: readonly Remote[];
};
/**
 * The remotes of one call, kept among its values, and the requests it sent.
 *
 * A handler reads through a remote it imported, with no call at hand, so a call keeps its line
 * among its values. The line counts each send by its label and outcome, so a refusal after a
 * send says what the call left (the guide: responded, refused, or sent without a response).
 */
export declare class Line {
    #private;
    constructor(tool: Named, around: Surroundings, fields: readonly string[]);
    run<Returned>(work: () => Promise<Returned>): Promise<Returned>;
    /**
     * @param remote - the remote that sends
     * @param method - GET, or the method of a request
     * @param path - the parts of the path below the URL of the server
     * @param more - the query, and the body as JSON
     * @returns the request, ready to leave
     * @throws a refusal DECLARATION for a remote the tool does not list or that is public,
     * URL_NOT_ALLOWED and ENV_MISSING as addressOf and tokenOf say
     */
    target(remote: Remote, method: string, path: readonly (string | number)[], more: {
        query?: Query;
        body?: string;
    }): Target;
    /**
     * One hop of a read of a public remote: a request with no token, to the whole URL, which
     * a mock matches whole too.
     *
     * @param remote - the public remote that reads
     * @param address - the URL a field named, or one a redirect led to
     * @param timeout - the milliseconds left of the try, which all its hops share
     * @param at - the field that named the URL, where a refused URL stands
     * @param first - the URL of the first hop, for every hop a redirect led on to, else
     * undefined; required, so no later hop is built without it
     * @returns the request, ready to leave; its message names the first URL
     * @throws a refusal DECLARATION for a remote the tool does not list or that is no public one,
     * URL_NOT_ALLOWED as publicAddressOf says
     */
    hop(remote: Remote, address: string, timeout: number, at: string, first: string | undefined): Target;
    /**
     * An allow-list: the top fields of the command that runs, checked once at the call, before
     * anything is read, so a read that would not fail refuses a wrong `at` too.
     *
     * @throws a bug refusal, DECLARATION, for any other name
     */
    standsAt(at: string): void;
    /** @returns the text of a body, or undefined for bytes that are no UTF-8 */
    text(body: {
        bytes: Uint8Array;
    } | {
        text: string;
    }): string | undefined;
    /** @returns the bytes of a body, a text of a mock as UTF-8 */
    bytes(body: {
        bytes: Uint8Array;
    } | {
        text: string;
    }): Uint8Array<ArrayBufferLike>;
    /** @returns the URL a location leads to, read against the one it came from */
    leadsTo(location: string, from: string): string | undefined;
    /** @returns the limits of the remote, which the tool lists */
    limits(remote: Remote): {
        timeout: number;
        bytes: number;
        redirects: number;
    };
    /**
     * Cold: each subscription sends anew, and an unsubscribe before the answer aborts the send of
     * the network. A remote with a mock of the test responds from it, in the process, and its body
     * counts against the limit of the request as the network counts it.
     */
    exchange(target: Target): Observable<Incoming | Unreached | NotPublic>;
    /** A mock responds at once and starts no timer, so a test of a busy server waits for nothing. */
    pause(remote: Remote, ms: number): import("rxjs").Observable<number>;
    /** @returns the send, which counts as without a response until its response comes */
    sending(label: string): Sent;
    /**
     * The URL and the token of every remote, checked before a call writes a file, since adx cannot
     * know which one `apply` sends through.
     *
     * @throws as the first request to a remote of the tool would, before any is made
     */
    ready(): void;
    /** @returns whether the call sent a request, which may have taken effect */
    sent(): boolean;
    /** @returns one sentence per outcome of the sends of the call, for the state of its answer */
    state(): string[];
}
/** @throws a bug refusal, DECLARATION, for a remote used while no call of its tool runs */
export declare function lineNow(): Line;
export {};

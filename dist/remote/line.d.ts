import type { Incoming, NotPublic, Outgoing, Remote, Surroundings, Unreached } from '#core';
import type { Observable } from './exchange.rxjs.ts';
type Query = Readonly<Record<string, string | number | undefined>>;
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
export declare class Line {
    #private;
    constructor(tool: Named, around: Surroundings, fields: readonly string[]);
    run<Returned>(work: () => Promise<Returned>): Promise<Returned>;
    target(remote: Remote, method: string, path: readonly (string | number)[], more: {
        query?: Query;
        body?: string;
    }): Target;
    hop(remote: Remote, address: string, timeout: number, at: string, first: string | undefined): Target;
    standsAt(at: string): void;
    text(body: {
        bytes: Uint8Array;
    } | {
        text: string;
    }): string | undefined;
    bytes(body: {
        bytes: Uint8Array;
    } | {
        text: string;
    }): Uint8Array<ArrayBufferLike>;
    leadsTo(location: string, from: string): string | undefined;
    limits(remote: Remote): {
        timeout: number;
        bytes: number;
        redirects: number;
    };
    exchange(target: Target): Observable<Incoming | Unreached | NotPublic>;
    pause(remote: Remote, ms: number): import("rxjs").Observable<number>;
    sending(label: string): Sent;
    ready(): void;
    sent(): boolean;
    state(): string[];
}
export declare function lineNow(): Line;
export {};
